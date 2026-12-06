export const PAYMENT_RETURNS = ['success', 'cancelled'] as const

export type PaymentReturn = (typeof PAYMENT_RETURNS)[number]

export type PaymentsSearch = {
  payment?: PaymentReturn
}

const isPaymentReturn = (value: unknown): value is PaymentReturn => PAYMENT_RETURNS.some((item) => item === value)

/** What the provider's page sent the payer back with; anything else is ignored */
export const validatePaymentsSearch = (search: Record<string, unknown>): PaymentsSearch => ({ payment: isPaymentReturn(search.payment) ? search.payment : undefined })
