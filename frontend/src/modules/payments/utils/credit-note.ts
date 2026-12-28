import type { Invoice } from '@shigjetademy/shared/payments'
import { formatMoney } from '#/lib/payment-terms'

type CreditNoteCopy = {
  paidWithCredit: string
  partlyWithCredit: (params: { credit: string; rest: string }) => string
}

/** How much of the invoice the student's credit paid: all of it, or part with the rest still to pay; null when none */
export const getCreditNote = ({ invoice, copy }: { invoice: Invoice; copy: CreditNoteCopy }) => {
  if (invoice.credit_minor === 0) return null
  if (invoice.credit_minor >= invoice.amount_minor) return copy.paidWithCredit
  return copy.partlyWithCredit({ credit: formatMoney({ minor: invoice.credit_minor, currency: invoice.currency }), rest: formatMoney({ minor: invoice.amount_minor - invoice.credit_minor, currency: invoice.currency }) })
}
