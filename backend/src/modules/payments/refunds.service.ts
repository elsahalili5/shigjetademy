// Gives money back for a paid invoice, in part or in full, and reverses the platform fee in the same proportion. The provider is asked first; the ledger gets its negative
// entry only once the provider has accepted the refund, and the amount is checked against what is still refundable under a lock on the payment, so two refunds
// racing can never give back more than was paid.
import type { Prisma } from '@generated/prisma/client.ts'
import { isPaymentCurrency, splitRefund } from '@shigjetademy/shared/money'
import { HttpError } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import { logPaymentActivity } from './payment-activity.ts'
import { getPaymentProvider } from './provider-registry.ts'
import type { PaymentProvider } from './payment-provider.ts'
import { getCreditBalances, getInvoiceRefundableMinor, lockStudent, pickCreditRefundSources } from './student-credit.ts'

type RefundInvoiceParams = {
  organizationId: string
  invoiceId: string
  requestedByUserId: string
  /** Left out for everything still refundable */
  amountMinor?: number
  reason?: string
}

export type RefundResult = {
  id: string
  amount_minor: number
  refunded_minor: number
}

const lockPayment = (tx: Prisma.TransactionClient, paymentId: string) => tx.$queryRaw`SELECT id FROM "Payment" WHERE id = ${paymentId}::uuid FOR UPDATE`

/** What has been given back or is being given back for this payment */
const sumRefunds = async ({ tx, paymentId, statuses }: { tx: Prisma.TransactionClient; paymentId: string; statuses: Array<'PENDING' | 'SUCCEEDED'> }) => {
  const total = await tx.refund.aggregate({ where: { payment_id: paymentId, status: { in: statuses } }, _sum: { amount_minor: true } })
  return total._sum.amount_minor ?? 0
}

const reserveRefund = ({ organizationId, invoiceId, requestedByUserId, amountMinor, reason }: RefundInvoiceParams) =>
  prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findFirst({ where: { invoice_id: invoiceId, organization_id: organizationId, status: 'SUCCEEDED' }, select: { id: true, amount_minor: true, currency: true, provider_payment_id: true } })
    if (!payment) throw new HttpError(404, 'There is no payment on this invoice to refund.')
    if (!payment.provider_payment_id) throw new HttpError(409, 'This payment can’t be refunded online.')
    await lockPayment(tx, payment.id)
    const paidBack = await sumRefunds({ tx, paymentId: payment.id, statuses: ['PENDING', 'SUCCEEDED'] })
    if (paidBack >= payment.amount_minor) throw new HttpError(409, 'This payment has already been refunded in full.')
    // What became the student's credit when they moved course is refunded from their credit, so it is never given back twice
    const refundable = await getInvoiceRefundableMinor({ db: tx, invoiceId, paymentMinor: payment.amount_minor })
    if (refundable <= 0) throw new HttpError(409, 'What’s left of this payment is the student’s credit. Refund it from their credit instead.')
    const amount = amountMinor ?? refundable
    if (amount > refundable) throw new HttpError(400, 'That is more than can still be refunded.')
    const refund = await tx.refund.create({ data: { organization_id: organizationId, payment_id: payment.id, invoice_id: invoiceId, amount_minor: amount, currency: payment.currency, reason, requested_by_user_id: requestedByUserId } })
    return { refund, payment: { id: payment.id, amount_minor: payment.amount_minor, providerPaymentId: payment.provider_payment_id } }
  })

type Reserved = { refund: LedgerRefund & { id: string }; payment: { id: string; amount_minor: number; providerPaymentId: string } }

type LedgerRefund = {
  id: string
  organization_id: string
  invoice_id: string
  amount_minor: number
  currency: string
  /** Who started it here; null for one made in the provider's dashboard */
  requested_by_user_id: string | null
}

type WriteRefundLedgerParams = {
  tx: Prisma.TransactionClient
  refund: LedgerRefund
  payment: { id: string; amount_minor: number }
}

/** The negative ledger entry for a refund the provider has accepted. The fee given back is worked out from everything refunded before, so the pieces always add up to the original fee. Returns the total refunded so far. */
const writeRefundLedger = async ({ tx, refund, payment }: WriteRefundLedgerParams) => {
  const original = await tx.ledgerEntry.findFirstOrThrow({ where: { payment_id: payment.id, kind: 'PAYMENT' }, select: { fee_minor: true, fee_rate_bps: true } })
  const before = await tx.ledgerEntry.aggregate({ where: { payment_id: payment.id, kind: 'REFUND' }, _sum: { gross_minor: true } })
  const refundedBeforeMinor = -(before._sum.gross_minor ?? 0)
  const { feeBackMinor, netBackMinor } = splitRefund({ feeMinor: original.fee_minor, grossMinor: payment.amount_minor, refundedBeforeMinor, refundMinor: refund.amount_minor })
  await tx.ledgerEntry.create({
    data: {
      organization_id: refund.organization_id,
      payment_id: payment.id,
      invoice_id: refund.invoice_id,
      refund_id: refund.id,
      kind: 'REFUND',
      gross_minor: -refund.amount_minor,
      fee_minor: -feeBackMinor,
      net_minor: -netBackMinor,
      fee_rate_bps: original.fee_rate_bps,
      currency: refund.currency,
    },
  })
  await logPaymentActivity({ tx, action: 'PAYMENT_REFUNDED', invoiceId: refund.invoice_id, actorId: refund.requested_by_user_id })
  return refundedBeforeMinor + refund.amount_minor
}

const settleRefund = ({ refund, payment }: Reserved, providerRefundId: string) =>
  prisma.$transaction(async (tx) => {
    await lockPayment(tx, payment.id)
    const { count } = await tx.refund.updateMany({ where: { id: refund.id, status: 'PENDING' }, data: { status: 'SUCCEEDED', provider_refund_id: providerRefundId } })
    if (count === 0) return null
    return writeRefundLedger({ tx, refund, payment })
  })

type RecordProviderRefundParams = {
  tx: Prisma.TransactionClient
  providerPaymentId: string
  providerRefundId: string
  amountMinor: number
  currency: string | null
  reason: string | null
}

export type ProviderRefundOutcome = 'refunded' | 'already_processed' | 'unknown_payment' | 'mismatch'

/** A refund made in the provider's own dashboard: recorded the same way as one staff start here, so the ledger and the fee reversal stay true. One seen before, or for more than is left, is not recorded twice. */
export const recordProviderRefund = async ({ tx, providerPaymentId, providerRefundId, amountMinor, currency, reason }: RecordProviderRefundParams): Promise<ProviderRefundOutcome> => {
  const payment = await tx.payment.findFirst({ where: { provider_payment_id: providerPaymentId, status: 'SUCCEEDED' }, select: { id: true, organization_id: true, invoice_id: true, amount_minor: true, currency: true } })
  if (!payment) return 'unknown_payment'
  await lockPayment(tx, payment.id)
  if (await tx.refund.findFirst({ where: { payment_id: payment.id, provider_refund_id: providerRefundId }, select: { id: true } })) return 'already_processed'
  const refundable = payment.amount_minor - (await sumRefunds({ tx, paymentId: payment.id, statuses: ['PENDING', 'SUCCEEDED'] }))
  if (currency !== payment.currency || amountMinor < 1 || amountMinor > refundable) return 'mismatch'
  const refund = await tx.refund.create({
    data: { organization_id: payment.organization_id, payment_id: payment.id, invoice_id: payment.invoice_id, amount_minor: amountMinor, currency: payment.currency, status: 'SUCCEEDED', provider_refund_id: providerRefundId, reason: reason ?? 'Refunded in the payment provider’s dashboard' },
  })
  await writeRefundLedger({ tx, refund, payment })
  return 'refunded'
}

export const refundInvoice = async (params: RefundInvoiceParams): Promise<RefundResult> => {
  // Another organization's invoice is not found before anything else is said about it
  const invoice = await prisma.invoice.findFirst({ where: { id: params.invoiceId, organization_id: params.organizationId }, select: { id: true } })
  if (!invoice) throw new HttpError(404, 'Invoice not found')
  const provider = getPaymentProvider()
  if (!provider) throw new HttpError(503, 'Online payments aren’t set up yet.')
  const reserved = await reserveRefund(params)
  const refundedMinor = await sendRefund({ provider, reserved })
  if (refundedMinor === 'refused') throw new HttpError(502, 'The payment provider couldn’t process the refund. Nothing was refunded.')
  return { id: reserved.refund.id, amount_minor: reserved.refund.amount_minor, refunded_minor: refundedMinor ?? reserved.refund.amount_minor }
}

/** Asks the provider for a reserved refund and records its answer. A refusal moves nothing, reverses no fee and keeps the attempt as failed. */
const sendRefund = async ({ provider, reserved }: { provider: PaymentProvider; reserved: Reserved }) => {
  const { refund, payment } = reserved
  if (!isPaymentCurrency(refund.currency)) throw new Error(`Unsupported currency ${refund.currency}`)
  let providerRefundId: string
  try {
    providerRefundId = (await provider.createRefund({ refundId: refund.id, providerPaymentId: payment.providerPaymentId, amountMinor: refund.amount_minor, currency: refund.currency })).providerRefundId
  } catch (error) {
    await prisma.refund.update({ where: { id: refund.id }, data: { status: 'FAILED', failure_reason: error instanceof Error ? error.message : 'The provider refused the refund.' } })
    return 'refused' as const
  }
  return settleRefund(reserved, providerRefundId)
}

type RefundCreditParams = {
  organizationId: string
  studentId: string
  requestedByUserId: string
  /** Left out for all of the student's credit */
  amountMinor?: number
}

export type CreditRefundResult = {
  refunded_minor: number
  /** Part of the refund the provider refused; that part stays as credit */
  failed_minor: number
}

/** Reserves a refund of the student's credit under their lock: one refund per payment it came from, each with the credit row that takes it off the balance */
const reserveCreditRefund = ({ organizationId, studentId, requestedByUserId, amountMinor }: RefundCreditParams) =>
  prisma.$transaction(async (tx) => {
    const student = await tx.student.findFirst({ where: { id: studentId, organization_id: organizationId }, select: { id: true } })
    if (!student) throw new HttpError(404, 'Student not found')
    await lockStudent(tx, studentId)
    const balance = (await getCreditBalances({ db: tx, studentId }))[0]
    if (!balance) throw new HttpError(409, 'This student has no credit to refund.')
    const amount = amountMinor ?? balance.amount_minor
    if (amount > balance.amount_minor) throw new HttpError(400, 'That is more than the student’s credit.')
    const sources = await pickCreditRefundSources({ tx, studentId, currency: balance.currency, amountMinor: amount })
    const reserved: Reserved[] = []
    for (const source of sources) {
      await lockPayment(tx, source.paymentId)
      const refund = await tx.refund.create({
        data: { organization_id: organizationId, payment_id: source.paymentId, invoice_id: source.invoiceId, amount_minor: source.amountMinor, currency: balance.currency, reason: 'Refund of the student’s credit', requested_by_user_id: requestedByUserId, from_credit: true },
      })
      await tx.studentCreditEntry.create({
        data: { organization_id: organizationId, student_id: studentId, kind: 'REFUNDED', amount_minor: -source.amountMinor, currency: balance.currency, invoice_id: source.invoiceId, course_id: source.courseId, refund_id: refund.id, actor_id: requestedByUserId },
      })
      reserved.push({ refund, payment: { id: source.paymentId, amount_minor: source.paymentMinor, providerPaymentId: source.providerPaymentId } })
    }
    return reserved
  })

/** Gives the student's credit back to whoever paid, through the payments it came from. A part the provider refuses stays as credit. */
export const refundCredit = async (params: RefundCreditParams): Promise<CreditRefundResult> => {
  const provider = getPaymentProvider()
  if (!provider) throw new HttpError(503, 'Online payments aren’t set up yet.')
  const reserved = await reserveCreditRefund(params)
  let refunded = 0
  let failed = 0
  for (const item of reserved) {
    if ((await sendRefund({ provider, reserved: item })) === 'refused') failed += item.refund.amount_minor
    else refunded += item.refund.amount_minor
  }
  if (refunded === 0) throw new HttpError(502, 'The payment provider couldn’t process the refund. Nothing was refunded.')
  return { refunded_minor: refunded, failed_minor: failed }
}
