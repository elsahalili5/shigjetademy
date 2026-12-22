// Money is whole minor units (cents) with its currency, never a float. The platform fee is worked out here and only ever stored by the backend.

/** The currencies a course can be priced in */
export const PAYMENT_CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF', 'ALL'] as const

export type PaymentCurrency = (typeof PAYMENT_CURRENCIES)[number]

/** Every supported currency has two decimals */
export const MINOR_UNITS_PER_MAJOR = 100

/** 10000 basis points is 100% */
export const BASIS_POINTS = 10_000

/** Shigjetademy's platform commission on course fees, in basis points: 3%. Each organization stores its own rate, starting from this one. */
export const PLATFORM_COMMISSION_BPS = 300

/** The largest single amount, in minor units: 1,000,000.00 */
export const MAX_AMOUNT_MINOR = 100_000_000

export const isPaymentCurrency = (value: string): value is PaymentCurrency => PAYMENT_CURRENCIES.some((currency) => currency === value)

type SplitParams = {
  grossMinor: number
  feeRateBps: number
}

/** The platform fee on a payment, rounded half up to a whole minor unit, and what the institution keeps: the two always add up to the gross. 100.00 at 300 bps is 3.00 and 97.00. */
export const splitPayment = ({ grossMinor, feeRateBps }: SplitParams) => {
  const feeMinor = Math.floor((grossMinor * feeRateBps + BASIS_POINTS / 2) / BASIS_POINTS)
  return { feeMinor, netMinor: grossMinor - feeMinor }
}

type RefundSplitParams = {
  /** The payment's original fee */
  feeMinor: number
  grossMinor: number
  /** Already refunded before this one, and this one */
  refundedBeforeMinor: number
  refundMinor: number
}

/** The share of the original fee to give back for one refund. Worked out on the running total, so partial refunds never give back more than the fee, and a full refund gives back all of it. */
export const splitRefund = ({ feeMinor, grossMinor, refundedBeforeMinor, refundMinor }: RefundSplitParams) => {
  const feeBackAfter = Math.round((feeMinor * (refundedBeforeMinor + refundMinor)) / grossMinor)
  const feeBackBefore = Math.round((feeMinor * refundedBeforeMinor) / grossMinor)
  const feeBackMinor = feeBackAfter - feeBackBefore
  return { feeBackMinor, netBackMinor: refundMinor - feeBackMinor }
}

/** "12.5" or "12.50" as 1250, or null for anything that isn't an amount with at most two decimals, for the forms */
export const toMinorUnits = (text: string) => {
  const match = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(text.trim())
  if (!match) return null
  return Number(match[1]) * MINOR_UNITS_PER_MAJOR + Number((match[2] ?? '').padEnd(2, '0'))
}

/** 1250 as "12.50", for the forms */
export const fromMinorUnits = (minor: number) => (minor / MINOR_UNITS_PER_MAJOR).toFixed(2)
