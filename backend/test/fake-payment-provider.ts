import { createHmac, timingSafeEqual } from 'node:crypto'
import { HttpError } from '@lib/httpError.ts'
import type { CreateCheckoutParams, CreateRefundParams, ParseWebhookParams, PaymentEvent, PaymentProvider } from '@modules/payments/payment-provider.ts'

const SECRET = 'whsec_test_fake'

const sign = (body: string) => createHmac('sha256', SECRET).update(body).digest('hex')

export type FakeEvent = {
  id: string
  type: 'succeeded' | 'failed' | 'refunded'
  paymentId: string | null
  checkoutId?: string | null
  providerPaymentId?: string
  amountMinor?: number | null
  currency?: string | null
  reason?: string
  providerRefundId?: string
  ourRefundId?: string
}

/** The body and signature a provider would send for this event; a wrong signature is for testing the refusal */
export const signedWebhook = (event: FakeEvent, { isTampered = false } = {}) => {
  const body = JSON.stringify(event)
  return { body, signature: isTampered ? 'bad-signature' : sign(body) }
}

export const createFakePaymentProvider = () => {
  const checkouts: CreateCheckoutParams[] = []
  const refunds: CreateRefundParams[] = []
  let isFailing = false
  let isEmbedded = false
  let isRefundFailing = false

  const provider: PaymentProvider = {
    name: 'FAKE',
    createCheckout: async (params) => {
      if (isFailing) throw new Error('The provider is down')
      checkouts.push(params)
      if (isEmbedded) return { checkoutId: `cs_fake_${params.paymentId}`, url: null, clientSecret: `secret_${params.paymentId}` }
      return { checkoutId: `cs_fake_${params.paymentId}`, url: `https://checkout.fake.test/${params.paymentId}`, clientSecret: null }
    },
    createRefund: async (params) => {
      if (isRefundFailing) throw new Error('The provider refused the refund')
      refunds.push(params)
      return { providerRefundId: `re_fake_${params.refundId}` }
    },
    parseWebhook: ({ rawBody, signature }: ParseWebhookParams): PaymentEvent | null => {
      const expected = Buffer.from(sign(rawBody.toString('utf8')))
      const given = Buffer.from(signature ?? '')
      if (given.length !== expected.length || !timingSafeEqual(given, expected)) throw new HttpError(400, 'Invalid signature')
      const event = JSON.parse(rawBody.toString('utf8')) as FakeEvent
      return {
        eventId: event.id,
        eventType: `fake.${event.type}`,
        outcome: event.type,
        paymentId: event.paymentId,
        checkoutId: event.checkoutId === undefined ? (event.paymentId ? `cs_fake_${event.paymentId}` : null) : event.checkoutId,
        providerPaymentId: event.providerPaymentId ?? (event.paymentId ? `pi_fake_${event.paymentId}` : null),
        amountMinor: event.amountMinor ?? null,
        currency: event.currency ?? null,
        reason: event.reason ?? null,
        providerRefundId: event.providerRefundId ?? null,
        ourRefundId: event.ourRefundId ?? null,
        payload: event,
      }
    },
  }

  return {
    provider,
    checkouts,
    refunds,
    useEmbeddedCheckout: (value: boolean) => {
      isEmbedded = value
    },
    failNextRefunds: (value: boolean) => {
      isRefundFailing = value
    },
    failNextCheckouts: (value: boolean) => {
      isFailing = value
    },
  }
}
