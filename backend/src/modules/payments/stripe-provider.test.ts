import Stripe from 'stripe'
import { describe, expect, it, vi } from 'vitest'
import { createStripeClient, createStripeProvider } from './stripe-provider.ts'
import type { StripeClient } from './stripe-provider.ts'

// Stripe's own signing helper stands in for Stripe: nothing here reaches the network or moves money
const SECRET = 'whsec_test_secret'

const stripe = new Stripe('sk_test_123')

const session = (overrides: Partial<Stripe.Checkout.Session> = {}) =>
  ({ id: 'cs_test_1', object: 'checkout.session', payment_status: 'paid', amount_total: 10_000, currency: 'eur', payment_intent: 'pi_test_1', metadata: { payment_id: 'pay-1' }, ...overrides }) as Stripe.Checkout.Session

const event = (type: string, object: Stripe.Checkout.Session) => ({ id: `evt_${type}`, object: 'event', type, data: { object } })

const signed = (body: object, secret = SECRET) => {
  const payload = JSON.stringify(body)
  return { rawBody: Buffer.from(payload), signature: stripe.webhooks.generateTestHeaderString({ payload, secret }) }
}

const provider = createStripeProvider({ client: stripe as unknown as StripeClient, webhookSecret: SECRET })

describe('the Stripe provider', () => {
  describe('webhook signatures', () => {
    it('reads an event signed with the webhook secret', () => {
      expect(provider.parseWebhook(signed(event('checkout.session.completed', session())))).toMatchObject({ outcome: 'succeeded', paymentId: 'pay-1', checkoutId: 'cs_test_1', providerPaymentId: 'pi_test_1', amountMinor: 10_000, currency: 'EUR' })
    })

    it('refuses an event signed with another secret, a missing signature, or a body changed after signing', () => {
      expect(() => provider.parseWebhook(signed(event('checkout.session.completed', session()), 'whsec_other'))).toThrow('Invalid signature')
      expect(() => provider.parseWebhook({ rawBody: Buffer.from('{}'), signature: undefined })).toThrow('Missing signature')
      const { rawBody, signature } = signed(event('checkout.session.completed', session()))
      expect(() => provider.parseWebhook({ rawBody: Buffer.from(rawBody.toString().replace('10000', '1')), signature })).toThrow('Invalid signature')
    })
  })

  describe('what an event means', () => {
    it('counts only a paid completed session, and waits for the later event of a bank-style method', () => {
      expect(provider.parseWebhook(signed(event('checkout.session.completed', session({ payment_status: 'unpaid' }))))).toBeNull()
      expect(provider.parseWebhook(signed(event('checkout.session.async_payment_succeeded', session())))).toMatchObject({ outcome: 'succeeded' })
    })

    it('reads a failed or expired checkout as a failure with its reason', () => {
      expect(provider.parseWebhook(signed(event('checkout.session.async_payment_failed', session({ payment_status: 'unpaid' }))))).toMatchObject({ outcome: 'failed' })
      expect(provider.parseWebhook(signed(event('checkout.session.expired', session({ payment_status: 'unpaid' }))))).toMatchObject({ outcome: 'failed', reason: expect.stringContaining('expired') })
    })

    it('reads a finished refund, with our refund id when we started it and none when it came from the dashboard', () => {
      const refund = (overrides: object) => ({ id: 're_1', object: 'refund', status: 'succeeded', amount: 2_500, currency: 'eur', payment_intent: 'pi_test_1', metadata: {}, ...overrides })
      const refundEvent = (type: string, object: object) => ({ id: `evt_${type}`, object: 'event', type, data: { object } })

      expect(provider.parseWebhook(signed(refundEvent('refund.created', refund({}))))).toMatchObject({ outcome: 'refunded', providerPaymentId: 'pi_test_1', providerRefundId: 're_1', amountMinor: 2_500, currency: 'EUR', ourRefundId: null })
      expect(provider.parseWebhook(signed(refundEvent('refund.updated', refund({ metadata: { refund_id: 'ours-1' } }))))).toMatchObject({ outcome: 'refunded', ourRefundId: 'ours-1' })
      expect(provider.parseWebhook(signed(refundEvent('refund.created', refund({ status: 'pending' }))))).toBeNull()
    })

    it('ignores events that decide nothing', () => {
      expect(provider.parseWebhook(signed(event('customer.created', session())))).toBeNull()
    })
  })

  describe('creating a checkout', () => {
    it('opens a hosted payment for the amount we send, with our payment id and an idempotency key', async () => {
      const create = vi.fn().mockResolvedValue({ id: 'cs_test_9', client_secret: 'cs_test_9_secret_abc' })
      const client = { checkout: { sessions: { create } }, webhooks: stripe.webhooks } as unknown as StripeClient

      const checkout = await createStripeProvider({ client, webhookSecret: SECRET }).createCheckout({
        paymentId: 'pay-1',
        amountMinor: 12_345,
        currency: 'EUR',
        description: 'Mathematics · Group A · Course fee',
        successUrl: 'https://app.test/ok',
        cancelUrl: 'https://app.test/no',
      })

      expect(checkout).toEqual({ checkoutId: 'cs_test_9', url: null, clientSecret: 'cs_test_9_secret_abc' })
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ mode: 'payment', ui_mode: 'embedded_page', redirect_on_completion: 'never', client_reference_id: 'pay-1', metadata: { payment_id: 'pay-1' }, line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: 12_345, product_data: { name: 'Mathematics · Group A · Course fee' } } }] }),
        { idempotencyKey: 'checkout-pay-1' },
      )
    })

    it('fails when Stripe answers without a client secret', async () => {
      const client = { checkout: { sessions: { create: vi.fn().mockResolvedValue({ id: 'cs_test_9', client_secret: null }) } }, webhooks: stripe.webhooks } as unknown as StripeClient

      await expect(createStripeProvider({ client, webhookSecret: SECRET }).createCheckout({ paymentId: 'p', amountMinor: 100, currency: 'EUR', description: 'x', successUrl: 'a', cancelUrl: 'b' })).rejects.toThrow('without a client secret')
    })
  })

  describe('the key', () => {
    it('accepts a test-mode key and refuses anything else, so no real payment can be taken', () => {
      expect(() => createStripeClient('sk_test_abc')).not.toThrow()
      expect(() => createStripeClient('sk_live_abc')).toThrow('test-mode')
      expect(() => createStripeClient('rk_live_abc')).toThrow('test-mode')
      expect(() => createStripeClient('')).toThrow('test-mode')
    })
  })
})
