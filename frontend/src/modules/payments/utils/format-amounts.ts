import type { MoneyAmount } from '@shigjetademy/shared/payments'
import { formatMoney } from '#/lib/payment-terms'

/** "€100.00", or "€100.00 and $20.00" when more than one currency is owed */
export const formatAmounts = (amounts: MoneyAmount[]) => amounts.map((amount) => formatMoney({ minor: amount.amount_minor, currency: amount.currency })).join(' and ')
