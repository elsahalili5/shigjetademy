export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api'

/** Stripe's publishable key (pk_test_...), safe to ship to the browser; without it the payment form can't be shown */
export const STRIPE_PUBLISHABLE_KEY: string | undefined = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || undefined
