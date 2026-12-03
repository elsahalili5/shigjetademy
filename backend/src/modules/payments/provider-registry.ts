import type { PaymentProvider } from './payment-provider.ts'
import { createSimulatedProvider } from './simulated-provider.ts'
import { createStripeClient, createStripeProvider } from './stripe-provider.ts'

let override: PaymentProvider | null | undefined
let configured: PaymentProvider | null | undefined

const fromEnvironment = (): PaymentProvider | null => {
  const secretKey = process.env.STRIPE_SECRET_KEY
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
  if (secretKey && webhookSecret) return createStripeProvider({ client: createStripeClient(secretKey), webhookSecret })
  // A developer's machine can opt in to a stand-in provider; it never exists in production
  if (process.env.PAYMENTS_SIMULATED === 'true' && process.env.NODE_ENV !== 'production') return createSimulatedProvider()
  return null
}

/** The provider payments go through, or null when none is configured, in which case invoices stay unpaid and checkout answers 503 */
export const getPaymentProvider = (): PaymentProvider | null => {
  if (override !== undefined) return override
  configured ??= fromEnvironment()
  return configured
}

/** For tests: use this provider (or none) instead of the one from the environment; undefined goes back to the environment */
export const setPaymentProvider = (provider: PaymentProvider | null | undefined) => {
  override = provider
}
