// A stand-in for Stripe on a developer's machine: "paying" opens a page of our own with a button, and the button sends the same kind of signed event a real provider
// would, through the same webhook code. It is only ever created when PAYMENTS_SIMULATED is set outside production, and no money exists anywhere in it.
import { createHmac, timingSafeEqual } from 'node:crypto'
import { HttpError } from '@lib/httpError.ts'
import type { CreateCheckoutParams, CreatedCheckout, CreatedRefund, ParseWebhookParams, PaymentEvent, PaymentProvider } from './payment-provider.ts'

export const SIMULATED_PROVIDER = 'SIMULATED'

// Not a secret: the simulated provider exists only on a developer's machine, and the event it signs never leaves the process
const SIMULATED_SIGNING_KEY = 'simulated-provider-signing-key'

export type SimulatedEvent = {
  id: string
  type: 'succeeded' | 'failed'
  paymentId: string
  checkoutId: string
  amountMinor: number
  currency: string
  reason?: string
}

const sign = (body: string) => createHmac('sha256', SIMULATED_SIGNING_KEY).update(body).digest('hex')

/** The body and signature the provider would send for this event */
export const signSimulatedEvent = (event: SimulatedEvent) => {
  const rawBody = Buffer.from(JSON.stringify(event))
  return { rawBody, signature: sign(rawBody.toString('utf8')) }
}

const apiUrl = () => (process.env.API_URL ?? `http://localhost:${process.env.PORT ?? 3001}`).replace(/\/$/, '')

export const getSimulatedCheckoutId = (paymentId: string) => `sim_cs_${paymentId}`

export const createSimulatedProvider = (): PaymentProvider => ({
  name: SIMULATED_PROVIDER,

  createCheckout: async ({ paymentId, successUrl, cancelUrl }: CreateCheckoutParams): Promise<CreatedCheckout> => {
    const query = new URLSearchParams({ success: successUrl, cancel: cancelUrl })
    return { checkoutId: getSimulatedCheckoutId(paymentId), url: `${apiUrl()}/api/dev/payments/${paymentId}?${query.toString()}`, clientSecret: null }
  },

  createRefund: async ({ refundId }): Promise<CreatedRefund> => ({ providerRefundId: `sim_re_${refundId}` }),

  parseWebhook: ({ rawBody, signature }: ParseWebhookParams): PaymentEvent | null => {
    const expected = Buffer.from(sign(rawBody.toString('utf8')))
    const given = Buffer.from(signature ?? '')
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) throw new HttpError(400, 'Invalid signature')
    const event = JSON.parse(rawBody.toString('utf8')) as SimulatedEvent
    return {
      eventId: event.id,
      eventType: `simulated.${event.type}`,
      outcome: event.type,
      paymentId: event.paymentId,
      checkoutId: event.checkoutId,
      providerPaymentId: `sim_pi_${event.paymentId}`,
      amountMinor: event.amountMinor,
      currency: event.currency,
      reason: event.reason ?? null,
      payload: event,
    }
  },
})
