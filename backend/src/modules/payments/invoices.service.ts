// Reading invoices (staff all of them, a student or parent one student's) and voiding an unpaid one. Nothing here changes an issued invoice's amount or terms.
import type { Prisma } from '@generated/prisma/client.ts'
import { isPaymentCurrency } from '@shigjetademy/shared/money'
import type { Invoice, InvoiceStatus } from '@shigjetademy/shared/payments'
import { toDay } from '@lib/calendar-day.ts'
import { getOrganizationToday } from '@lib/current-period.ts'
import { HttpError } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import { logPaymentActivity } from './payment-activity.ts'
import { getRefundableMinors, returnCredit } from './student-credit.ts'
import { syncStudentAccess } from './student-access.service.ts'

import { getPendingSince } from './pending-payments.ts'

export { getPendingSince, PENDING_PAYMENT_HOURS } from './pending-payments.ts'

const invoiceSelect = {
  id: true,
  description: true,
  amount_minor: true,
  credit_minor: true,
  currency: true,
  due_date: true,
  status: true,
  issued_at: true,
  paid_at: true,
  voided_at: true,
  student: { select: { id: true, first_name: true, last_name: true } },
  course: { select: { id: true, name: true } },
} as const satisfies Prisma.InvoiceSelect

type StoredInvoice = Prisma.InvoiceGetPayload<{ select: typeof invoiceSelect }>

type ToInvoiceParams = {
  invoice: StoredInvoice
  today: string
  pendingInvoiceIds: Set<string>
  refundedByInvoice: Map<string, number>
  refundableByInvoice: Map<string, number>
}

const toInvoiceJson = ({ invoice, today, pendingInvoiceIds, refundedByInvoice, refundableByInvoice }: ToInvoiceParams): Invoice => {
  if (!isPaymentCurrency(invoice.currency)) throw new Error(`Unsupported currency ${invoice.currency}`)
  const dueDate = toDay(invoice.due_date)
  return {
    id: invoice.id,
    description: invoice.description,
    amount_minor: invoice.amount_minor,
    credit_minor: invoice.credit_minor,
    currency: invoice.currency,
    due_date: dueDate,
    status: invoice.status,
    issued_at: invoice.issued_at.toISOString(),
    paid_at: invoice.paid_at?.toISOString() ?? null,
    voided_at: invoice.voided_at?.toISOString() ?? null,
    student: invoice.student,
    course: invoice.course,
    is_overdue: invoice.status === 'OPEN' && dueDate < today,
    has_pending_payment: pendingInvoiceIds.has(invoice.id),
    refunded_minor: refundedByInvoice.get(invoice.id) ?? 0,
    refundable_minor: Math.max(0, refundableByInvoice.get(invoice.id) ?? 0),
  }
}

/** What each paid invoice can still refund online, worked out the same way the refund itself checks it */
const getRefundableByInvoice = async (invoiceIds: string[]) => {
  const payments = await prisma.payment.findMany({ where: { invoice_id: { in: invoiceIds }, status: 'SUCCEEDED', provider_payment_id: { not: null } }, select: { invoice_id: true, amount_minor: true } })
  return getRefundableMinors({ db: prisma, payments: payments.map((payment) => ({ invoiceId: payment.invoice_id, paymentMinor: payment.amount_minor })) })
}

type ListInvoicesParams = {
  organizationId: string
  studentId?: string
  status?: InvoiceStatus
}

/** The organization's invoices, soonest due first among the open ones, newest first otherwise; never another organization's */
export const listInvoices = async ({ organizationId, studentId, status }: ListInvoicesParams): Promise<Invoice[]> => {
  const invoices = await prisma.invoice.findMany({
    where: { organization_id: organizationId, student_id: studentId, status },
    orderBy: [{ due_date: 'asc' }, { id: 'asc' }],
    select: invoiceSelect,
    take: 500,
  })
  const [today, pending, refunds] = await Promise.all([
    getOrganizationToday({ db: prisma, organizationId }),
    prisma.payment.findMany({ where: { invoice_id: { in: invoices.map((invoice) => invoice.id) }, status: 'PENDING', created_at: { gt: getPendingSince() } }, select: { invoice_id: true } }),
    prisma.refund.groupBy({ by: ['invoice_id'], where: { invoice_id: { in: invoices.map((invoice) => invoice.id) }, status: 'SUCCEEDED' }, _sum: { amount_minor: true } }),
  ])
  const pendingInvoiceIds = new Set(pending.map((payment) => payment.invoice_id))
  const refundedByInvoice = new Map(refunds.map((row) => [row.invoice_id, row._sum.amount_minor ?? 0]))
  const refundableByInvoice = await getRefundableByInvoice(invoices.filter((invoice) => invoice.status === 'PAID').map((invoice) => invoice.id))
  return invoices.map((invoice) => toInvoiceJson({ invoice, today, pendingInvoiceIds, refundedByInvoice, refundableByInvoice }))
}

type VoidInvoiceParams = {
  organizationId: string
  invoiceId: string
  /** The staff member voiding it, for the activity log */
  actorId: string
}

/** Voids an invoice nobody has paid and nobody is paying: the row stays, marked void, so the history is whole. A payment in progress or a paid invoice cannot be voided. */
export const voidInvoice = async ({ organizationId, invoiceId, actorId }: VoidInvoiceParams): Promise<Invoice> => {
  const voided = await prisma.$transaction(async (tx) => {
    const invoice = await tx.invoice.findFirst({ where: { id: invoiceId, organization_id: organizationId }, select: { id: true, status: true, organization_id: true, student_id: true, course_id: true, currency: true, credit_minor: true } })
    if (!invoice) throw new HttpError(404, 'Invoice not found')
    if (invoice.status === 'PAID') throw new HttpError(409, 'This invoice is paid, so it can’t be voided.')
    if (invoice.status === 'VOID') throw new HttpError(409, 'This invoice is already void.')
    const inProgress = await tx.payment.count({ where: { invoice_id: invoice.id, status: 'PENDING', created_at: { gt: getPendingSince() } } })
    if (inProgress > 0) throw new HttpError(409, 'A payment for this invoice is in progress. Try again once it finishes.')
    // Only an open invoice is voided, so a payment confirmed in between wins
    const { count } = await tx.invoice.updateMany({ where: { id: invoice.id, status: 'OPEN' }, data: { status: 'VOID', voided_at: new Date() } })
    if (count === 0) throw new HttpError(409, 'This invoice changed while you were voiding it. Reload and try again.')
    // Credit spent on it goes back to the student
    await returnCredit({ tx, invoice, actorId })
    await logPaymentActivity({ tx, action: 'INVOICE_VOIDED', invoiceId: invoice.id, actorId })
    const voided = await tx.invoice.findUniqueOrThrow({ where: { id: invoice.id }, select: invoiceSelect })
    // A voided invoice is no longer owed, so it can end a suspension
    await syncStudentAccess({ db: tx, organizationId, studentId: voided.student.id, actorId })
    return voided
  })
  const today = await getOrganizationToday({ db: prisma, organizationId })
  return toInvoiceJson({ invoice: voided, today, pendingInvoiceIds: new Set(), refundedByInvoice: new Map(), refundableByInvoice: new Map() })
}
