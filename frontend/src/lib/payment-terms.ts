import type { CoursePayment } from '@shigjetademy/shared/payments'
import { MINOR_UNITS_PER_MAJOR } from '@shigjetademy/shared/money'
import { getIntlLocale, getLocale } from '#/lib/i18n'
import { paymentTermsMessages } from './payment-terms.messages'

type FormatMoneyParams = {
  minor: number
  currency: string
}

/** An amount in minor units as money in the user's locale, like €120.00 */
export const formatMoney = ({ minor, currency }: FormatMoneyParams) => new Intl.NumberFormat(getIntlLocale(), { style: 'currency', currency }).format(minor / MINOR_UNITS_PER_MAJOR)

type PaymentTerms = {
  /** One line to show beside the course: Free, €120.00 once, €45.00 per month */
  summary: string
  /** What the student pays and when, one line each */
  details: string[]
}

const describeDue = (days: number) => paymentTermsMessages[getLocale()].due(days)

/** A course's payment terms in plain words, for staff enrolling a student and for the family reading them */
export const describePayment = (payment: CoursePayment): PaymentTerms => {
  const m = paymentTermsMessages[getLocale()]
  switch (payment.payment_type) {
    case 'FREE':
      return { summary: m.free, details: [m.noPayment] }
    case 'ONE_TIME':
      return { summary: m.once(formatMoney({ minor: payment.amount_minor, currency: payment.currency })), details: [m.paidOnce] }
    case 'MONTHLY':
      return { summary: m.perMonth(formatMoney({ minor: payment.amount_minor, currency: payment.currency })), details: [m.invoicedMonthly] }
    case 'YEARLY':
      return { summary: m.perYear(formatMoney({ minor: payment.amount_minor, currency: payment.currency })), details: [m.invoicedYearly] }
    case 'CUSTOM': {
      const total = payment.installments.reduce((sum, item) => sum + item.amount_minor, 0)
      return {
        summary: m.installments({ count: payment.installments.length, total: formatMoney({ minor: total, currency: payment.currency }) }),
        details: payment.installments.map((item) => `${formatMoney({ minor: item.amount_minor, currency: payment.currency })} ${describeDue(item.due_after_days)}`),
      }
    }
    default: {
      const unhandled: never = payment
      return unhandled
    }
  }
}
