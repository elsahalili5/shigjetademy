// Stripe Checkout in test mode: a hosted payment page per invoice, and a signed webhook that says whether it was paid. The platform's own account collects the money;
// the 97% owed to an institution is tracked in the ledger, so nothing here depends on Stripe Connect.
import Stripe from 'stripe'
import { HttpError } from '@lib/httpError.ts'
import type { CreateCheckoutParams, CreatedCheckout, CreateRefundParams, CreatedRefund, ParseWebhookParams, PaymentEvent, PaymentProvider } from './payment-provider.ts'

export const STRIPE_PROVIDER = 'STRIPE'

/** What the adapter uses of the Stripe client, so a test can stand in for it */
export type StripeClient = {
  checkout: { sessions: { create: (params: Stripe.Checkout.SessionCreateParams, options: Stripe.RequestOptions) => Promise<Stripe.Checkout.Session> } }
  refunds: { create: (params: Stripe.RefundCreateParams, options: Stripe.RequestOptions) => Promise<Stripe.Refund> }
  webhooks: { constructEvent: (payload: Buffer, signature: string, secret: string) => Stripe.Event }
}

type StripeProviderParams = {
  client: StripeClient
  webhookSecret: string
}

const toPaymentEvent = ({ event, outcome, reason }: { event: Stripe.Event; outcome: PaymentEvent['outcome']; reason: string | null }): PaymentEvent => {
  const session = event.data.object as Stripe.Checkout.Session
  const intent = session.payment_intent
  return {
    eventId: event.id,
    eventType: event.type,
    outcome,
    paymentId: session.metadata?.payment_id ?? null,
    checkoutId: session.id,
    providerPaymentId: typeof intent === 'string' ? intent : (intent?.id ?? null),
    amountMinor: session.amount_total,
    currency: session.currency ? session.currency.toUpperCase() : null,
    reason,
    payload: event,
  }
}

/** A refund the provider reports as done. One we started carries our refund id and is settled by the refund service itself; one made in the provider's dashboard has none. */
const toRefundEvent = (event: Stripe.Event): PaymentEvent | null => {
  const refund = event.data.object as Stripe.Refund
  if (refund.status !== 'succeeded') return null
  const intent = refund.payment_intent
  return {
    eventId: event.id,
    eventType: event.type,
    outcome: 'refunded',
    paymentId: null,
    checkoutId: null,
    providerPaymentId: typeof intent === 'string' ? intent : (intent?.id ?? null),
    amountMinor: refund.amount,
    currency: refund.currency.toUpperCase(),
    reason: refund.reason ?? null,
    providerRefundId: refund.id,
    ourRefundId: refund.metadata?.refund_id ?? null,
    payload: event,
  }
}

/** The webhook events that decide a payment: paid now, paid later (a bank method), failed later, or never completed */
const mapEvent = (event: Stripe.Event): PaymentEvent | null => {
  switch (event.type) {
    case 'checkout.session.completed': {
      // A bank-style method completes the session before the money arrives; only a paid session counts, and the async events settle the rest
      const session = event.data.object
      return session.payment_status === 'paid' ? toPaymentEvent({ event, outcome: 'succeeded', reason: null }) : null
    }
    case 'checkout.session.async_payment_succeeded':
      return toPaymentEvent({ event, outcome: 'succeeded', reason: null })
    case 'checkout.session.async_payment_failed':
      return toPaymentEvent({ event, outcome: 'failed', reason: 'The payment failed.' })
    case 'checkout.session.expired':
      return toPaymentEvent({ event, outcome: 'failed', reason: 'The checkout expired before it was paid.' })
    case 'refund.created':
    case 'refund.updated':
      return toRefundEvent(event)
    default:
      return null
  }
}

export const createStripeProvider = ({ client, webhookSecret }: StripeProviderParams): PaymentProvider => ({
  name: STRIPE_PROVIDER,

  createCheckout: async ({ paymentId, amountMinor, currency, description }: CreateCheckoutParams): Promise<CreatedCheckout> => {
    const session = await client.checkout.sessions.create(
      {
        mode: 'payment',
        line_items: [{ quantity: 1, price_data: { currency: currency.toLowerCase(), unit_amount: amountMinor, product_data: { name: description } } }],
        client_reference_id: paymentId,
        metadata: { payment_id: paymentId },
        payment_intent_data: { metadata: { payment_id: paymentId } },
        // The payment form is shown inside our own page; the browser learns of completion from the form itself, and the invoice is marked paid only by the signed webhook
        ui_mode: 'embedded_page',
        redirect_on_completion: 'never',
      },
      { idempotencyKey: `checkout-${paymentId}` },
    )
    if (!session.client_secret) throw new Error('Stripe returned a checkout without a client secret')
    return { checkoutId: session.id, url: null, clientSecret: session.client_secret }
  },

  createRefund: async ({ refundId, providerPaymentId, amountMinor }: CreateRefundParams): Promise<CreatedRefund> => {
    const refund = await client.refunds.create({ payment_intent: providerPaymentId, amount: amountMinor, metadata: { refund_id: refundId } }, { idempotencyKey: `refund-${refundId}` })
    return { providerRefundId: refund.id }
  },

  parseWebhook: ({ rawBody, signature }: ParseWebhookParams) => {
    if (!signature) throw new HttpError(400, 'Missing signature')
    let event: Stripe.Event
    try {
      event = client.webhooks.constructEvent(rawBody, signature, webhookSecret)
    } catch {
      throw new HttpError(400, 'Invalid signature')
    }
    return mapEvent(event)
  },
})

/** The real client, from the secret key. A key that isn't a test key is refused outright: this build never takes real payments. */
export const createStripeClient = (secretKey: string): StripeClient => {
  if (!secretKey.startsWith('sk_test_')) throw new Error('Only Stripe test-mode keys (sk_test_...) are accepted')
  return new Stripe(secretKey)
}
