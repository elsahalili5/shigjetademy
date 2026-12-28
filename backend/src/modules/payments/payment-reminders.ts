// Emails a student's parents a few days before an invoice falls due, and again a few days after if it is still unpaid. Each stage goes out once per invoice:
// it is claimed in the database before sending, so a second run or a second server sends nothing, and a send that fails is released to be tried on the next run.
import type { Prisma } from '@generated/prisma/client.ts'
import { MINOR_UNITS_PER_MAJOR } from '@shigjetademy/shared/money'
import { PAYMENT_GRACE_DAYS, REMINDER_DAYS_AFTER_DUE, REMINDER_DAYS_BEFORE_DUE } from '@shigjetademy/shared/payments'
import { addDays, toDate, toDay } from '@lib/calendar-day.ts'
import { getOrganizationToday } from '@lib/current-period.ts'
import { EMAIL_INTL_LOCALES, sendPaymentReminderEmail } from '@lib/mailer.ts'
import { DEFAULT_LOCALE } from '@shigjetademy/shared/auth'
import type { Locale } from '@shigjetademy/shared/auth'
import { prisma } from '@lib/prisma.ts'
import { getSuspensionDay } from './student-access-rules.ts'

type ReminderStage = 'BEFORE_DUE' | 'OVERDUE'

const STAGE_COLUMNS = { BEFORE_DUE: 'reminded_before_at', OVERDUE: 'reminded_after_at' } as const satisfies Record<ReminderStage, keyof Prisma.InvoiceWhereInput>

const DEFAULT_MAIL_FROM = 'no-reply@shigjetademy.local'

const appUrl = () => (process.env.APP_URL ?? 'http://localhost:5173').replace(/\/$/, '')

const invoiceSelect = {
  id: true,
  description: true,
  amount_minor: true,
  credit_minor: true,
  currency: true,
  due_date: true,
  student: {
    select: {
      id: true,
      first_name: true,
      user: { select: { email: true, locale: true } },
      guardians: { select: { guardian: { select: { first_name: true, email: true, user: { select: { email: true, locale: true } } } } } },
    },
  },
} as const satisfies Prisma.InvoiceSelect

type ReminderInvoice = Prisma.InvoiceGetPayload<{ select: typeof invoiceSelect }>

type Recipient = { to: string; locale: Locale; firstName: string; isToStudent: boolean; link: string }

/** The student's linked parents with an email; the student themself only when no parent has one */
const getRecipients = (invoice: ReminderInvoice): Recipient[] => {
  const { student } = invoice
  const seen = new Set<string>()
  const parents: Recipient[] = []
  for (const { guardian } of student.guardians) {
    const email = (guardian.user?.email ?? guardian.email)?.trim().toLowerCase()
    if (!email || seen.has(email)) continue
    seen.add(email)
    parents.push({ to: email, locale: guardian.user?.locale ?? DEFAULT_LOCALE, firstName: guardian.first_name, isToStudent: false, link: `${appUrl()}/dashboard/my-children/${student.id}?tab=payments` })
  }
  if (parents.length > 0) return parents
  return student.user ? [{ to: student.user.email, locale: student.user.locale, firstName: student.first_name, isToStudent: true, link: `${appUrl()}/dashboard/my-payments` }] : []
}

const formatDay = ({ day, locale }: { day: string; locale: Locale }) => new Intl.DateTimeFormat(EMAIL_INTL_LOCALES[locale], { dateStyle: 'long', timeZone: 'UTC' }).format(toDate(day))

type FormatAmountParams = { amountMinor: number; currency: string; locale: Locale }

const formatAmount = ({ amountMinor, currency, locale }: FormatAmountParams) => new Intl.NumberFormat(EMAIL_INTL_LOCALES[locale], { style: 'currency', currency }).format(amountMinor / MINOR_UNITS_PER_MAJOR)

type Organization = { id: string; name: string; email: string | null; sector: 'PUBLIC' | 'PRIVATE' }

type SendStageParams = {
  organization: Organization
  invoice: ReminderInvoice
  stage: ReminderStage
}

/** Claims the stage, then emails each recipient; if any send fails the claim is released so the next run tries again. Returns whether it was sent. */
const sendStage = async ({ organization, invoice, stage }: SendStageParams) => {
  const column = STAGE_COLUMNS[stage]
  const recipients = getRecipients(invoice)
  if (recipients.length === 0) return false
  const { count } = await prisma.invoice.updateMany({ where: { id: invoice.id, status: 'OPEN', [column]: null }, data: { [column]: new Date() } })
  if (count === 0) return false
  const dueDay = toDay(invoice.due_date)
  // A public school never pauses anyone over money, so its overdue email says nothing about access
  const pauseDay = stage === 'OVERDUE' && organization.sector === 'PRIVATE' ? getSuspensionDay(dueDay) : null
  try {
    for (const recipient of recipients) {
      await sendPaymentReminderEmail({
        to: recipient.to,
        locale: recipient.locale,
        recipientFirstName: recipient.firstName,
        studentFirstName: invoice.student.first_name,
        isToStudent: recipient.isToStudent,
        organizationName: organization.name,
        replyTo: organization.email ?? (process.env.MAIL_FROM || DEFAULT_MAIL_FROM),
        description: invoice.description,
        amount: formatAmount({ amountMinor: invoice.amount_minor - invoice.credit_minor, currency: invoice.currency, locale: recipient.locale }),
        dueDate: formatDay({ day: dueDay, locale: recipient.locale }),
        kind: stage,
        pauseDate: pauseDay ? formatDay({ day: pauseDay, locale: recipient.locale }) : null,
        link: recipient.link,
      })
    }
    return true
  } catch (error) {
    console.error(`Sending the ${stage} reminder for invoice ${invoice.id} failed; it will be tried again on the next run`, error)
    await prisma.invoice.update({ where: { id: invoice.id }, data: { [column]: null } })
    return false
  }
}

const activeStudent = { student: { status: 'ACTIVE' } } as const satisfies Prisma.InvoiceWhereInput

/** Sends every reminder due today in every active organization, on each organization's own calendar day. Returns how many invoices were reminded. */
export const sendPaymentReminders = async () => {
  const organizations = await prisma.organization.findMany({
    where: { status: 'ACTIVE', invoices: { some: { status: 'OPEN', OR: [{ reminded_before_at: null }, { reminded_after_at: null }] } } },
    select: { id: true, name: true, email: true, sector: true },
  })
  let sent = 0
  for (const organization of organizations) {
    const today = await getOrganizationToday({ db: prisma, organizationId: organization.id })
    const [beforeDue, overdue] = await Promise.all([
      // Falling due within the next few days, so a day the job missed is caught up the next day
      prisma.invoice.findMany({
        where: { organization_id: organization.id, status: 'OPEN', reminded_before_at: null, due_date: { gt: toDate(today), lte: toDate(addDays({ day: today, days: REMINDER_DAYS_BEFORE_DUE })) }, ...activeStudent },
        select: invoiceSelect,
      }),
      // Overdue by a few days, and not so long ago that a new deployment emails about old debts
      prisma.invoice.findMany({
        where: {
          organization_id: organization.id,
          status: 'OPEN',
          reminded_after_at: null,
          due_date: { lte: toDate(addDays({ day: today, days: -REMINDER_DAYS_AFTER_DUE })), gte: toDate(addDays({ day: today, days: -PAYMENT_GRACE_DAYS })) },
          ...activeStudent,
        },
        select: invoiceSelect,
      }),
    ])
    for (const invoice of beforeDue) if (await sendStage({ organization, invoice, stage: 'BEFORE_DUE' })) sent += 1
    for (const invoice of overdue) if (await sendStage({ organization, invoice, stage: 'OVERDUE' })) sent += 1
  }
  return sent
}
