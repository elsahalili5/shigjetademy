// A student's credit: what they had paid for a course they moved away from, kept to pay their next invoices. The balance is the sum of the student's credit
// rows, and every change to it runs under a lock on the student, so two moves, issues or refunds racing can never spend the same credit twice.
// Credit moves no money: the platform fee was taken on the payment it came from, so spending it writes no ledger entry.
import type { Prisma } from '@generated/prisma/client.ts'
import { isPaymentCurrency } from '@shigjetademy/shared/money'
import type { MovableCredit, StudentCreditBalance, StudentWithCredit } from '@shigjetademy/shared/payments'
import { toDay } from '@lib/calendar-day.ts'
import { getUnusedDays, getUnusedMinor } from './credit-proration.ts'
import { getPendingSince } from './pending-payments.ts'
import { HttpError, refuseField } from '@lib/httpError.ts'
import type { prisma } from '@lib/prisma.ts'

type Db = Prisma.TransactionClient | typeof prisma

/** Refunds that have given or are giving money back */
const LIVE_REFUND = ['PENDING', 'SUCCEEDED'] as const

/** Serializes every change to one student's credit */
export const lockStudent = (tx: Prisma.TransactionClient, studentId: string) => tx.$queryRaw`SELECT id FROM "Student" WHERE id = ${studentId}::uuid FOR UPDATE`

/** A refund of credit counts against the balance while it hasn't failed */
const liveEntryFilter = { OR: [{ refund_id: null }, { refund: { status: { in: [...LIVE_REFUND] } } }] } as const satisfies Prisma.StudentCreditEntryWhereInput

/** The student's credit in each currency, for any of their courses, the largest first; currencies with nothing left are left out. A student belongs to one school, so it is never shared. */
export const getCreditBalances = async ({ db, studentId }: { db: Db; studentId: string }): Promise<StudentCreditBalance[]> => {
  const rows = await db.studentCreditEntry.groupBy({ by: ['currency'], where: { student_id: studentId, ...liveEntryFilter }, _sum: { amount_minor: true } })
  return rows
    .flatMap((row) => {
      const amount = row._sum.amount_minor ?? 0
      if (amount <= 0 || !isPaymentCurrency(row.currency)) return []
      return [{ currency: row.currency, amount_minor: amount }]
    })
    .toSorted((a, b) => b.amount_minor - a.amount_minor)
}

type RefundSums = { direct: number; fromCredit: number }

/** Live refunds of each invoice, split into those of the invoice itself and those giving back credit that came from it */
const getRefundSums = async ({ db, invoiceIds }: { db: Db; invoiceIds: string[] }) => {
  const rows = await db.refund.groupBy({ by: ['invoice_id', 'from_credit'], where: { invoice_id: { in: invoiceIds }, status: { in: [...LIVE_REFUND] } }, _sum: { amount_minor: true } })
  const sums = new Map<string, RefundSums>()
  for (const row of rows) {
    const sum = sums.get(row.invoice_id) ?? { direct: 0, fromCredit: 0 }
    sums.set(row.invoice_id, row.from_credit ? { ...sum, fromCredit: sum.fromCredit + (row._sum.amount_minor ?? 0) } : { ...sum, direct: sum.direct + (row._sum.amount_minor ?? 0) })
  }
  return sums
}

/** What a paid invoice still holds, cash or credit, that can be turned into credit: its amount, less refunds of it and what was turned into credit before */
const getHeldMinor = ({ invoice, refunds }: { invoice: { amount_minor: number; credited_out_minor: number }; refunds: RefundSums | undefined }) =>
  Math.max(0, invoice.amount_minor - (refunds?.direct ?? 0) - invoice.credited_out_minor)

/**
 * What can still be refunded on the invoice itself: the payment, less every refund of it and the credit that came from it and is still credit.
 * That credit is given back through the student's credit instead, so it is never refunded twice.
 */
export const getInvoiceRefundableMinor = async ({ db, invoiceId, paymentMinor }: { db: Db; invoiceId: string; paymentMinor: number }) =>
  (await getRefundableMinors({ db, payments: [{ invoiceId, paymentMinor }] })).get(invoiceId) ?? 0

/** The same for many invoices at once, by invoice */
export const getRefundableMinors = async ({ db, payments }: { db: Db; payments: Array<{ invoiceId: string; paymentMinor: number }> }) => {
  const invoiceIds = payments.map((payment) => payment.invoiceId)
  const invoices = await db.invoice.findMany({ where: { id: { in: invoiceIds } }, select: { id: true, credited_out_minor: true } })
  const creditedOut = new Map(invoices.map((invoice) => [invoice.id, invoice.credited_out_minor]))
  const refunds = await getRefundSums({ db, invoiceIds })
  return new Map(
    payments.map(({ invoiceId, paymentMinor }) => {
      const sums = refunds.get(invoiceId) ?? { direct: 0, fromCredit: 0 }
      const stillCredit = (creditedOut.get(invoiceId) ?? 0) - sums.fromCredit
      return [invoiceId, paymentMinor - sums.direct - sums.fromCredit - stillCredit] as const
    }),
  )
}

/** What a paid invoice of the seat needs for its credit: its amount, the period it pays for, and what left it before */
const paidOfEnrolment = ({ db, enrolmentId }: { db: Db; enrolmentId: string }) =>
  db.invoice.findMany({
    where: { enrolment_id: enrolmentId, status: 'PAID' },
    orderBy: [{ due_date: 'desc' }, { id: 'desc' }],
    select: {
      id: true,
      description: true,
      amount_minor: true,
      credited_out_minor: true,
      currency: true,
      period_start: true,
      period_end: true,
      enrolment: { select: { enrolled_on: true } },
      group: { select: { academic_term: { select: { start_date: true, end_date: true } }, academic_year: { select: { start_date: true, end_date: true } } } },
    },
  })

type PaidInvoice = Awaited<ReturnType<typeof paidOfEnrolment>>[number]

/**
 * The days an invoice pays for. A month or a year carries its own period; a one-time fee or an installment pays for the course, which runs from the day
 * the student joined until the group's term, or its school year without one, ends.
 */
const getBillingPeriod = (invoice: PaidInvoice) => {
  if (invoice.period_start && invoice.period_end) return { periodStart: toDay(invoice.period_start), periodEnd: toDay(invoice.period_end) }
  const span = invoice.group.academic_term ?? invoice.group.academic_year
  const joined = toDay(invoice.enrolment.enrolled_on)
  const spanStart = toDay(span.start_date)
  return { periodStart: joined > spanStart ? joined : spanStart, periodEnd: toDay(span.end_date) }
}

/**
 * The credit each paid invoice of the seat gives on a move today: only an invoice whose period is still running counts, for the share of its days after
 * today, less what was refunded or turned into credit from it before. Months already over give nothing, so a student is never credited twice.
 */
const getCreditLines = async ({ db, enrolmentId, today }: { db: Db; enrolmentId: string; today: string }) => {
  const invoices = await paidOfEnrolment({ db, enrolmentId })
  const refunds = await getRefundSums({ db, invoiceIds: invoices.map((invoice) => invoice.id) })
  return invoices.flatMap((invoice) => {
    const period = getBillingPeriod(invoice)
    if (period.periodEnd < today) return []
    const { totalDays, unusedDays } = getUnusedDays({ ...period, lastUsedDay: today })
    const unusedMinor = getUnusedMinor({ amountMinor: invoice.amount_minor, ...period, lastUsedDay: today })
    const sums = refunds.get(invoice.id)
    const creditMinor = Math.max(0, Math.min(getHeldMinor({ invoice, refunds: sums }), unusedMinor - (sums?.direct ?? 0) - invoice.credited_out_minor))
    return [{ invoice, line: { invoice_id: invoice.id, description: invoice.description, amount_minor: invoice.amount_minor, period_start: period.periodStart, period_end: period.periodEnd, total_days: totalDays, unused_days: unusedDays, credit_minor: creditMinor } }]
  })
}

/** What a move to another course today can carry over as credit, with each running billing period behind it; null when no period paid for is still running */
export const getMovableCredit = async ({ db, enrolmentId, today }: { db: Db; enrolmentId: string; today: string }): Promise<MovableCredit | null> => {
  const lines = await getCreditLines({ db, enrolmentId, today })
  const currency = lines[0]?.invoice.currency
  if (!currency || !isPaymentCurrency(currency)) return null
  return { amount_minor: lines.reduce((sum, { line }) => sum + line.credit_minor, 0), currency, lines: lines.map(({ line }) => line) }
}

type MoveToCreditParams = {
  tx: Prisma.TransactionClient
  organizationId: string
  studentId: string
  enrolmentId: string
  amountMinor: number
  actorId: string
  /** The organization's day of the move, the last day the old course is used */
  today: string
  /** The course the student moves to, kept on the record; the credit pays any of their courses */
  targetCourseId: string
}

/** Turns up to the unused part of the running billing periods into the student's credit, latest period first; recorded on each invoice so it can't be taken twice */
export const moveToCredit = async ({ tx, organizationId, studentId, enrolmentId, amountMinor, actorId, today, targetCourseId }: MoveToCreditParams) => {
  await lockStudent(tx, studentId)
  const lines = await getCreditLines({ db: tx, enrolmentId, today })
  if (new Set(lines.map(({ invoice }) => invoice.currency)).size > 1) {
    throw refuseField({ field: 'credit_minor', status: 409, message: 'This student paid in more than one currency, so it can’t be moved as credit.' })
  }
  const movable = lines.reduce((sum, { line }) => sum + line.credit_minor, 0)
  if (amountMinor > movable) throw refuseField({ field: 'credit_minor', status: 400, message: 'That is more than the unused part of what the student paid for this course.' })

  let left = amountMinor
  for (const { invoice, line } of lines) {
    if (left === 0) break
    const take = Math.min(left, line.credit_minor)
    if (take === 0) continue
    await tx.invoice.update({ where: { id: invoice.id }, data: { credited_out_minor: { increment: take } } })
    await tx.studentCreditEntry.create({ data: { organization_id: organizationId, student_id: studentId, kind: 'MOVED', amount_minor: take, currency: invoice.currency, invoice_id: invoice.id, course_id: targetCourseId, actor_id: actorId } })
    left -= take
  }
  return { currency: lines[0]?.invoice.currency ?? null }
}

type IssuedInvoice = { id: string; student_id: string; organization_id: string; course_id: string; amount_minor: number; currency: string; due_date: Date }

/**
 * Pays newly issued invoices, for any of the student's courses, from their credit: soonest due first, then by invoice, so the order never changes. In full
 * when the credit covers it, which marks it paid, or in part with the rest paid online. Runs under the student's lock. Returns each invoice's credit.
 */
export const applyCredit = async ({ tx, invoices }: { tx: Prisma.TransactionClient; invoices: IssuedInvoice[] }) => {
  const applied = new Map<string, number>()
  const studentIds = [...new Set(invoices.map((invoice) => invoice.student_id))]
  for (const studentId of studentIds) {
    if ((await tx.studentCreditEntry.count({ where: { student_id: studentId } })) === 0) continue
    await lockStudent(tx, studentId)
    const balances = new Map<string, number>((await getCreditBalances({ db: tx, studentId })).map((balance) => [balance.currency, balance.amount_minor]))
    const own = invoices.filter((invoice) => invoice.student_id === studentId).toSorted((a, b) => a.due_date.getTime() - b.due_date.getTime() || a.id.localeCompare(b.id))
    for (const invoice of own) {
      const credit = Math.min(balances.get(invoice.currency) ?? 0, invoice.amount_minor)
      if (credit === 0) continue
      const isCovered = credit === invoice.amount_minor
      await tx.invoice.update({ where: { id: invoice.id }, data: { credit_minor: credit, ...(isCovered ? { status: 'PAID', paid_at: new Date() } : {}) } })
      await tx.studentCreditEntry.create({ data: { organization_id: invoice.organization_id, student_id: studentId, kind: 'APPLIED', amount_minor: -credit, currency: invoice.currency, invoice_id: invoice.id, course_id: invoice.course_id } })
      balances.set(invoice.currency, (balances.get(invoice.currency) ?? 0) - credit)
      applied.set(invoice.id, credit)
    }
  }
  return applied
}

/** Locks one invoice row, so a checkout starting at the same moment and credit paying it can't overlap */
export const lockInvoice = (tx: Prisma.TransactionClient, invoiceId: string) => tx.$queryRaw`SELECT id FROM "Invoice" WHERE id = ${invoiceId}::uuid FOR UPDATE`

export type OpenInvoicesCredit = {
  applied_minor: number
  /** Invoices the credit paid in full */
  paid_invoices: number
  /** Invoices it paid part of */
  part_paid_invoices: number
}

/**
 * Pays the student's invoices already open, for any of their courses, from their credit: oldest due date first, then by invoice. In full when the credit
 * covers what is left of it, which marks it paid, or in part. An invoice with a checkout still running is left alone, since the payer is charged the
 * amount it was started with. Runs under the student's lock and each invoice's, and writes no ledger entry: the fee was taken on the payment the credit came from.
 */
export const applyCreditToOpenInvoices = async ({ tx, organizationId, studentId }: { tx: Prisma.TransactionClient; organizationId: string; studentId: string }): Promise<OpenInvoicesCredit> => {
  const outcome: OpenInvoicesCredit = { applied_minor: 0, paid_invoices: 0, part_paid_invoices: 0 }
  await lockStudent(tx, studentId)
  const balances = new Map<string, number>((await getCreditBalances({ db: tx, studentId })).map((balance) => [balance.currency, balance.amount_minor]))
  if (balances.size === 0) return outcome
  const invoices = await tx.invoice.findMany({
    where: { organization_id: organizationId, student_id: studentId, status: 'OPEN', currency: { in: [...balances.keys()] } },
    orderBy: [{ due_date: 'asc' }, { id: 'asc' }],
    select: { id: true, course_id: true, currency: true },
  })
  for (const { id } of invoices) {
    await lockInvoice(tx, id)
    // Read again under the lock: a payment may have confirmed it, or a checkout started, since the list was read
    const invoice = await tx.invoice.findUniqueOrThrow({ where: { id }, select: { id: true, status: true, course_id: true, currency: true, amount_minor: true, credit_minor: true } })
    const left = balances.get(invoice.currency) ?? 0
    if (invoice.status !== 'OPEN' || left === 0) continue
    const inProgress = await tx.payment.count({ where: { invoice_id: id, status: 'PENDING', created_at: { gt: getPendingSince() } } })
    if (inProgress > 0) continue
    const credit = Math.min(left, invoice.amount_minor - invoice.credit_minor)
    if (credit <= 0) continue
    const isCovered = invoice.credit_minor + credit === invoice.amount_minor
    await tx.invoice.update({ where: { id }, data: { credit_minor: { increment: credit }, ...(isCovered ? { status: 'PAID', paid_at: new Date() } : {}) } })
    await tx.studentCreditEntry.create({ data: { organization_id: organizationId, student_id: studentId, kind: 'APPLIED', amount_minor: -credit, currency: invoice.currency, invoice_id: id, course_id: invoice.course_id } })
    balances.set(invoice.currency, left - credit)
    outcome.applied_minor += credit
    if (isCovered) outcome.paid_invoices += 1
    else outcome.part_paid_invoices += 1
  }
  return outcome
}

/** A voided invoice gives back the credit spent on it to the student's balance, to pay any of their courses */
export const returnCredit = async ({ tx, invoice, actorId }: { tx: Prisma.TransactionClient; invoice: { id: string; organization_id: string; student_id: string; course_id: string; currency: string; credit_minor: number }; actorId: string }) => {
  if (invoice.credit_minor === 0) return
  await lockStudent(tx, invoice.student_id)
  await tx.studentCreditEntry.create({ data: { organization_id: invoice.organization_id, student_id: invoice.student_id, kind: 'RETURNED', amount_minor: invoice.credit_minor, currency: invoice.currency, invoice_id: invoice.id, course_id: invoice.course_id, actor_id: actorId } })
}

export type CreditRefundSource = { invoiceId: string; courseId: string; paymentId: string; amountMinor: number; providerPaymentId: string; paymentMinor: number }

/**
 * Where a refund of credit is paid back from: the paid invoices whose credit is still credit, latest first, each up to what its online payment can still give back,
 * until the amount is reached. Runs under the student's lock.
 */
export const pickCreditRefundSources = async ({ tx, studentId, currency, amountMinor }: { tx: Prisma.TransactionClient; studentId: string; currency: string; amountMinor: number }) => {
  const invoices = await tx.invoice.findMany({
    where: { student_id: studentId, currency, credited_out_minor: { gt: 0 }, payments: { some: { status: 'SUCCEEDED', provider_payment_id: { not: null } } } },
    orderBy: [{ due_date: 'desc' }, { id: 'desc' }],
    select: { id: true, course_id: true, credited_out_minor: true, payments: { where: { status: 'SUCCEEDED' }, select: { id: true, amount_minor: true, provider_payment_id: true } } },
  })
  const refunds = await getRefundSums({ db: tx, invoiceIds: invoices.map((invoice) => invoice.id) })
  const sources: CreditRefundSource[] = []
  let left = amountMinor
  for (const invoice of invoices) {
    const payment = invoice.payments[0]
    if (left === 0 || !payment?.provider_payment_id) continue
    const sums = refunds.get(invoice.id) ?? { direct: 0, fromCredit: 0 }
    const take = Math.min(left, invoice.credited_out_minor - sums.fromCredit, payment.amount_minor - sums.direct - sums.fromCredit)
    if (take <= 0) continue
    sources.push({ invoiceId: invoice.id, courseId: invoice.course_id, paymentId: payment.id, amountMinor: take, providerPaymentId: payment.provider_payment_id, paymentMinor: payment.amount_minor })
    left -= take
  }
  if (left > 0) throw new HttpError(409, 'Part of this credit didn’t come from an online payment, so it can’t be refunded online.')
  return sources
}

/** Every student of the organization with credit left, their total in each currency, the largest first */
export const listStudentsWithCredit = async ({ db, organizationId }: { db: Db; organizationId: string }): Promise<StudentWithCredit[]> => {
  const rows = await db.studentCreditEntry.groupBy({ by: ['student_id', 'currency'], where: { organization_id: organizationId, ...liveEntryFilter }, _sum: { amount_minor: true } })
  const withCredit = rows.filter((row) => (row._sum.amount_minor ?? 0) > 0)
  const students = await db.student.findMany({ where: { id: { in: withCredit.map((row) => row.student_id) }, organization_id: organizationId }, select: { id: true, first_name: true, last_name: true, student_number: true } })
  const studentById = new Map(students.map((student) => [student.id, student]))
  return withCredit
    .flatMap((row) => {
      const student = studentById.get(row.student_id)
      if (!student || !isPaymentCurrency(row.currency)) return []
      return [{ student, currency: row.currency, amount_minor: row._sum.amount_minor ?? 0 }]
    })
    .toSorted((a, b) => b.amount_minor - a.amount_minor)
}
