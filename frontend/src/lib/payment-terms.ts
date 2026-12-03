import type { CoursePayment } from '@shigjetademy/shared/payments'
import { MINOR_UNITS_PER_MAJOR } from '@shigjetademy/shared/money'

type FormatMoneyParams = {
  minor: number
  currency: string
}

/** An amount in minor units as money in the user's locale, like €120.00 */
export const formatMoney = ({ minor, currency }: FormatMoneyParams) => new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(minor / MINOR_UNITS_PER_MAJOR)

type PaymentTerms = {
  /** One line to show beside the course: Free, €120.00 once, €45.00 per month */
  summary: string
  /** What the student pays and when, one line each */
  details: string[]
}

const describeDue = (days: number) => {
  if (days === 0) return 'at enrolment'
  return days === 1 ? '1 day after enrolment' : `${days} days after enrolment`
}

/** A course's payment terms in plain words, for staff enrolling a student and for the family reading them */
export const describePayment = (payment: CoursePayment): PaymentTerms => {
  switch (payment.payment_type) {
    case 'FREE':
      return { summary: 'Free', details: ['No payment is required.'] }
    case 'ONE_TIME':
      return { summary: `${formatMoney({ minor: payment.amount_minor, currency: payment.currency })} once`, details: ['Paid once for the whole course.'] }
    case 'MONTHLY':
      return { summary: `${formatMoney({ minor: payment.amount_minor, currency: payment.currency })} per month`, details: ['Invoiced each month while the student is enrolled.'] }
    case 'YEARLY':
      return { summary: `${formatMoney({ minor: payment.amount_minor, currency: payment.currency })} per year`, details: ['Invoiced each year while the student is enrolled.'] }
    case 'CUSTOM': {
      const total = payment.installments.reduce((sum, item) => sum + item.amount_minor, 0)
      return {
        summary: `${payment.installments.length === 1 ? '1 installment' : `${payment.installments.length} installments`} · ${formatMoney({ minor: total, currency: payment.currency })} in total`,
        details: payment.installments.map((item) => `${formatMoney({ minor: item.amount_minor, currency: payment.currency })} ${describeDue(item.due_after_days)}`),
      }
    }
    default: {
      const unhandled: never = payment
      return unhandled
    }
  }
}
