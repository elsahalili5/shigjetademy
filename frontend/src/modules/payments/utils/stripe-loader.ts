import { loadStripe } from '@stripe/stripe-js'
import type { Stripe } from '@stripe/stripe-js'
import { STRIPE_PUBLISHABLE_KEY } from '#/api/config'

let stripePromise: Promise<Stripe | null> | null = null

/** Stripe.js, loaded once, the first time a payment form is shown; null without a publishable key */
export const getStripe = () => {
  if (!STRIPE_PUBLISHABLE_KEY) return null
  stripePromise ??= loadStripe(STRIPE_PUBLISHABLE_KEY)
  return stripePromise
}
