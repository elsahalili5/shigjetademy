// Turns a provider's verified webhook into a payment outcome. This is the only place a payment becomes successful, and the only place the platform fee is worked out and
// written. The same event twice, or two events for one payment, change nothing the second time.
import type { Prisma } from '@generated/prisma/client.ts'
import { splitPayment } from '@shigjetademy/shared/money'
import { prisma } from '@lib/prisma.ts'
import type { PaymentEvent, PaymentProvider } from './payment-provider.ts'
import { logPaymentActivity } from './payment-activity.ts'
import { recordProviderRefund } from './refunds.service.ts'
import { syncStudentAccess } from './student-access.service.ts'

export type WebhookOutcome = 'paid' | 'failed' | 'refunded' | 'duplicate' | 'ignored' | 'unknown_payment' | 'mismatch' | 'invoice_not_open' | 'already_processed'

const isUniqueViolation = (error: unknown) => typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002'

type ApplyParams = {
  tx: Prisma.TransactionClient
  event: PaymentEvent
}

const findPayment = (tx: Prisma.TransactionClient, event: PaymentEvent) =>
  event.paymentId ? tx.payment.findUnique({ where: { id: event.paymentId }, select: { id: true, organization_id: true, invoice_id: true, student_id: true, payer_user_id: true, status: true, amount_minor: true, currency: true, provider_checkout_id: true, invoice: { select: { status: true, amount_minor: true, credit_minor: true, currency: true } } } }) : null

const applySuccess = async ({ tx, event }: ApplyParams): Promise<WebhookOutcome> => {
  const payment = await findPayment(tx, event)
  if (!payment) return 'unknown_payment'
  if (payment.status === 'SUCCEEDED') return 'already_processed'
  // What the provider says was paid must be exactly what we asked for, on the checkout we opened; anything else is not counted
  const isSameCheckout = !payment.provider_checkout_id || payment.provider_checkout_id === event.checkoutId
  const isSameAmount = event.amountMinor === payment.amount_minor && event.currency === payment.currency && payment.invoice.amount_minor - payment.invoice.credit_minor === payment.amount_minor && payment.invoice.currency === payment.currency
  if (!isSameCheckout || !isSameAmount) {
    await tx.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { failure_reason: 'The provider reported a different checkout or amount than we asked for.' } })
    return 'mismatch'
  }
  if (payment.invoice.status !== 'OPEN') {
    // The money arrived for an invoice that is already paid or void: kept pending for review, with no commission recognised
    await tx.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { failure_reason: 'Paid after the invoice was no longer open. Needs a refund or review.' } })
    return 'invoice_not_open'
  }

  const now = new Date()
  const claimed = await tx.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { status: 'SUCCEEDED', paid_at: now, provider_payment_id: event.providerPaymentId, failure_reason: null } })
  if (claimed.count === 0) return 'already_processed'
  await tx.invoice.update({ where: { id: payment.invoice_id }, data: { status: 'PAID', paid_at: now } })
  // The rate is read now and written onto the entry, so a later change of the rate never rewrites what was earned
  const organization = await tx.organization.findUniqueOrThrow({ where: { id: payment.organization_id }, select: { fee_rate_bps: true } })
  const { feeMinor, netMinor } = splitPayment({ grossMinor: payment.amount_minor, feeRateBps: organization.fee_rate_bps })
  await tx.ledgerEntry.create({
    data: { organization_id: payment.organization_id, payment_id: payment.id, invoice_id: payment.invoice_id, kind: 'PAYMENT', gross_minor: payment.amount_minor, fee_minor: feeMinor, net_minor: netMinor, fee_rate_bps: organization.fee_rate_bps, currency: payment.currency },
  })
  await logPaymentActivity({ tx, action: 'INVOICE_PAID', invoiceId: payment.invoice_id, actorId: payment.payer_user_id })
  // Paying the last overdue invoice gives a suspended student their access back, in the same transaction as the payment
  await syncStudentAccess({ db: tx, organizationId: payment.organization_id, studentId: payment.student_id })
  return 'paid'
}

const applyFailure = async ({ tx, event }: ApplyParams): Promise<WebhookOutcome> => {
  const payment = await findPayment(tx, event)
  if (!payment) return 'unknown_payment'
  // A failure never touches a payment that already succeeded, and never creates a ledger entry, so no commission is taken on it
  const { count } = await tx.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { status: 'FAILED', failure_reason: event.reason ?? 'The payment failed.' } })
  if (count === 0) return 'already_processed'
  await logPaymentActivity({ tx, action: 'PAYMENT_FAILED', invoiceId: payment.invoice_id, actorId: payment.payer_user_id })
  return 'failed'
}

const applyRefund = async ({ tx, event }: ApplyParams): Promise<WebhookOutcome> => {
  // A refund we started is settled by the refund service when the provider answers it; this event is only its echo
  if (event.ourRefundId) return 'already_processed'
  if (!event.providerPaymentId || !event.providerRefundId || event.amountMinor === null) return 'unknown_payment'
  return recordProviderRefund({ tx, providerPaymentId: event.providerPaymentId, providerRefundId: event.providerRefundId, amountMinor: event.amountMinor, currency: event.currency, reason: event.reason })
}

const applyEvent = (params: ApplyParams): Promise<WebhookOutcome> => {
  switch (params.event.outcome) {
    case 'succeeded':
      return applySuccess(params)
    case 'failed':
      return applyFailure(params)
    case 'refunded':
      return applyRefund(params)
    default: {
      const unhandled: never = params.event.outcome
      return unhandled
    }
  }
}

type HandleWebhookParams = {
  provider: PaymentProvider
  rawBody: Buffer
  signature: string | undefined
}

/** Verifies and applies one webhook. A bad signature throws a 400 before anything is read or stored; an event already seen is acknowledged and not applied again. */
export const handlePaymentWebhook = async ({ provider, rawBody, signature }: HandleWebhookParams): Promise<WebhookOutcome> => {
  const event = provider.parseWebhook({ rawBody, signature })
  if (!event) return 'ignored'

  const run = async (): Promise<WebhookOutcome> =>
    prisma.$transaction(async (tx) => {
      const record = await tx.paymentWebhookEvent.create({ data: { provider: provider.name, event_id: event.eventId, event_type: event.eventType, payload: event.payload as Prisma.InputJsonValue }, select: { id: true } })
      const outcome = await applyEvent({ tx, event })
      await tx.paymentWebhookEvent.update({ where: { id: record.id }, data: { outcome, processed_at: new Date() } })
      return outcome
    })

  try {
    return await run()
  } catch (error) {
    // The same event delivered twice: its record already exists, so it is acknowledged. Any other refusal, like two payments racing for one invoice, is thrown so the
    // provider delivers it again, and the retry sees the invoice already paid.
    if (isUniqueViolation(error) && (await prisma.paymentWebhookEvent.findUnique({ where: { provider_event_id: { provider: provider.name, event_id: event.eventId } }, select: { id: true } }))) return 'duplicate'
    throw error
  }
}
