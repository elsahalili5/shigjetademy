// What the rest of the code needs from a payment provider, so Stripe is one adapter among others and tests use a fake. Nothing here moves real money: a provider only
// starts a hosted checkout and reports, through a signed webhook, what happened to it.
import type { PaymentCurrency } from '@shigjetademy/shared/money'

export type CreateCheckoutParams = {
  /** Our payment id: sent as metadata and as the idempotency key, so a retry never opens a second checkout */
  paymentId: string
  amountMinor: number
  currency: PaymentCurrency
  description: string
  successUrl: string
  cancelUrl: string
}

export type CreatedCheckout = {
  checkoutId: string
  /** A page to send the payer to, for a hosted checkout */
  url: string | null
  /** For a checkout shown inside our own page */
  clientSecret: string | null
}

/** What a provider's webhook means to us, whatever the provider calls it. Only these two outcomes ever change a payment. */
export type PaymentEvent = {
  /** The provider's event id: a repeat of it is the same event */
  eventId: string
  /** The raw event type, kept as received */
  eventType: string
  outcome: 'succeeded' | 'failed' | 'refunded'
  paymentId: string | null
  checkoutId: string | null
  providerPaymentId: string | null
  amountMinor: number | null
  currency: string | null
  /** For a failure: why */
  reason: string | null
  /** For a refund: the provider's refund id, and our refund id when we started it (a refund made in the provider's own dashboard has none) */
  providerRefundId?: string | null
  ourRefundId?: string | null
  /** The event as received, for the record */
  payload: unknown
}

export type ParseWebhookParams = {
  rawBody: Buffer
  signature: string | undefined
}

export type CreateRefundParams = {
  /** Our refund id: sent as the idempotency key, so a retry never refunds twice */
  refundId: string
  providerPaymentId: string
  amountMinor: number
  currency: PaymentCurrency
}

export type CreatedRefund = {
  providerRefundId: string
}

export type PaymentProvider = {
  name: string
  createCheckout: (params: CreateCheckoutParams) => Promise<CreatedCheckout>
  /** Gives money back for a payment the provider took; throws when the provider refuses */
  createRefund: (params: CreateRefundParams) => Promise<CreatedRefund>
  /** Verifies the signature on the raw body and returns the event, or null for an event type we don't act on; throws when the signature is wrong */
  parseWebhook: (params: ParseWebhookParams) => PaymentEvent | null
}
