// A student's access while they owe money. An invoice left unpaid past the grace period suspends the student's own access to the organization's learning features,
// and paying it (or staff voiding it) brings access back. Whether a request is refused is worked out from the open invoices at that moment, so nothing has to run
// on time for a suspension to start or end; syncing writes Student.access_suspended_at and an activity entry each time the state changes, from a request, a
// confirmed payment, a voided invoice or the hourly sweep. Nothing about the student, their work or their payments is changed or removed.
import type { Prisma } from '@generated/prisma/client.ts'
import { isPaymentCurrency } from '@shigjetademy/shared/money'
import { ACCESS_SUSPENDED_CODE, PAYMENT_GRACE_DAYS } from '@shigjetademy/shared/payments'
import type { OverdueStudent, StudentAccess } from '@shigjetademy/shared/payments'
import { todayDay } from '@shigjetademy/shared/calendar-day'
import { addDays, toDate, toDay } from '@lib/calendar-day.ts'
import { getOrganizationToday } from '@lib/current-period.ts'
import { prisma } from '@lib/prisma.ts'
import { getStudentAccess } from './student-access-rules.ts'
import type { OpenInvoiceAmount } from './student-access-rules.ts'

type Db = Prisma.TransactionClient | typeof prisma

const openInvoicesSelect = { where: { status: 'OPEN' }, select: { due_date: true, amount_minor: true, credit_minor: true, currency: true } } as const satisfies Prisma.Student$invoicesArgs

const toOpenInvoices = (invoices: Array<{ due_date: Date; amount_minor: number; credit_minor: number; currency: string }>): OpenInvoiceAmount[] =>
  invoices.map((invoice) => {
    if (!isPaymentCurrency(invoice.currency)) throw new Error(`Unsupported currency ${invoice.currency}`)
    return { due_date: toDay(invoice.due_date), amount_minor: invoice.amount_minor - invoice.credit_minor, currency: invoice.currency }
  })

type SyncStudentAccessParams = {
  db?: Db
  organizationId: string
  studentId: string
  /** Who caused a change, like the staff member who voided the invoice; null for the system */
  actorId?: string | null
  /** The organization's calendar day, when the caller already has it */
  today?: string
}

/** The student's access now, recording a suspension or a restoration if it changed since it was last looked at. Each change is written and logged once, even when two requests race. */
export const syncStudentAccess = async ({ db = prisma, organizationId, studentId, actorId = null, today }: SyncStudentAccessParams): Promise<StudentAccess | null> => {
  const student = await db.student.findFirst({
    where: { id: studentId, organization_id: organizationId },
    select: { id: true, first_name: true, last_name: true, user_id: true, access_suspended_at: true, invoices: openInvoicesSelect, organization: { select: { sector: true } } },
  })
  if (!student) return null
  const day = today ?? (await getOrganizationToday({ db, organizationId }))
  const access = getStudentAccess({ openInvoices: toOpenInvoices(student.invoices), today: day, suspendedAt: student.access_suspended_at, isPublic: student.organization.sector === 'PUBLIC' })
  const isSuspended = access.status === 'SUSPENDED'
  if (isSuspended === !!student.access_suspended_at) return access

  const now = new Date()
  const { count } = await db.student.updateMany({
    where: { id: student.id, access_suspended_at: isSuspended ? null : { not: null } },
    data: { access_suspended_at: isSuspended ? now : null },
  })
  if (count === 0) return access
  await db.activityLog.create({
    data: {
      // A suspension is the system's doing; a restoration is whoever settled the debt, or the system when the payment provider confirmed it
      actor_id: isSuspended ? null : actorId,
      action: isSuspended ? 'STUDENT_ACCESS_SUSPENDED' : 'STUDENT_ACCESS_RESTORED',
      organization_id: organizationId,
      target_user_id: student.user_id,
      subject_name: `${student.first_name} ${student.last_name}`,
    },
  })
  return { ...access, suspended_at: isSuspended ? now.toISOString() : null }
}

/** The student record linked to this login in the organization, if any */
const findOwnStudentId = async ({ organizationId, userId }: { organizationId: string; userId: string }) =>
  (await prisma.student.findFirst({ where: { organization_id: organizationId, user_id: userId, status: 'ACTIVE' }, select: { id: true } }))?.id ?? null

const EMPTY_ACCESS: StudentAccess = { status: 'ACTIVE', outstanding: [], overdue: [], overdue_since: null, suspends_on: null, suspended_at: null }

/** A signed-in student's own access; a login with no student record owes nothing */
export const getOwnStudentAccess = async ({ organizationId, userId }: { organizationId: string; userId: string }): Promise<StudentAccess> => {
  const studentId = await findOwnStudentId({ organizationId, userId })
  if (!studentId) return EMPTY_ACCESS
  return (await syncStudentAccess({ organizationId, studentId })) ?? EMPTY_ACCESS
}

export type AccessRefusal = { error: string; code: typeof ACCESS_SUSPENDED_CODE }

/** Why this student's request is refused, or null when they have access */
export const getStudentAccessRefusal = async ({ organizationId, userId }: { organizationId: string; userId: string }): Promise<AccessRefusal | null> => {
  const access = await getOwnStudentAccess({ organizationId, userId })
  if (access.status !== 'SUSPENDED') return null
  return { error: 'Your access is suspended because a payment is overdue. Pay the outstanding amount to restore it.', code: ACCESS_SUSPENDED_CODE }
}

const STATUS_ORDER = { SUSPENDED: 0, GRACE: 1, OVERDUE: 2 } as const

/** Students with an overdue invoice, suspended ones first, then the longest overdue; in a public organization they are all OVERDUE and none is suspended */
export const listOverdueStudents = async ({ organizationId }: { organizationId: string }): Promise<OverdueStudent[]> => {
  const [today, organization] = await Promise.all([
    getOrganizationToday({ db: prisma, organizationId }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { sector: true } }),
  ])
  const students = await prisma.student.findMany({
    where: { organization_id: organizationId, invoices: { some: { status: 'OPEN', due_date: { lt: toDate(today) } } } },
    select: { id: true, first_name: true, last_name: true, student_number: true, access_suspended_at: true, invoices: openInvoicesSelect },
  })
  const overdue: OverdueStudent[] = []
  for (const { invoices, access_suspended_at: suspendedAt, ...student } of students) {
    const access = getStudentAccess({ openInvoices: toOpenInvoices(invoices), today, suspendedAt, isPublic: organization.sector === 'PUBLIC' })
    if (access.status !== 'ACTIVE') overdue.push({ ...access, status: access.status, student })
  }
  return overdue.toSorted((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || (a.overdue_since ?? '').localeCompare(b.overdue_since ?? ''))
}

/**
 * Brings every student's recorded access in line with their invoices: suspends those whose grace period has run out and restores those who no longer owe.
 * A student who never signs in is still suspended and logged on time. Safe to run anywhere and as often as wanted: a change is written once.
 */
export const syncAllStudentAccess = async () => {
  // A little before the cutoff in any time zone; the sync itself decides with each organization's own day
  const dueBefore = toDate(addDays({ day: todayDay(), days: -(PAYMENT_GRACE_DAYS - 1) }))
  const students = await prisma.student.findMany({
    where: { OR: [{ access_suspended_at: { not: null } }, { invoices: { some: { status: 'OPEN', due_date: { lt: dueBefore } } } }] },
    select: { id: true, organization_id: true, access_suspended_at: true },
  })
  const todayOf = new Map<string, string>()
  let changed = 0
  for (const student of students) {
    const today = todayOf.get(student.organization_id) ?? (await getOrganizationToday({ db: prisma, organizationId: student.organization_id }))
    todayOf.set(student.organization_id, today)
    const access = await syncStudentAccess({ organizationId: student.organization_id, studentId: student.id, today })
    if ((access?.status === 'SUSPENDED') !== !!student.access_suspended_at) changed += 1
  }
  return changed
}

/** Lifts every recorded suspension in the organization, logging each restoration, for when it becomes public */
export const restoreOrganizationAccess = async ({ db = prisma, organizationId, actorId }: { db?: Db; organizationId: string; actorId: string | null }) => {
  const suspended = await db.student.findMany({ where: { organization_id: organizationId, access_suspended_at: { not: null } }, select: { id: true } })
  const today = await getOrganizationToday({ db, organizationId })
  for (const student of suspended) await syncStudentAccess({ db, organizationId, studentId: student.id, actorId, today })
}
