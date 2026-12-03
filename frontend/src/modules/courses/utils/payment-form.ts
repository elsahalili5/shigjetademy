import { toMinorUnits, fromMinorUnits } from '@shigjetademy/shared/money'
import type { PaymentCurrency } from '@shigjetademy/shared/money'
import { coursePaymentSchema } from '@shigjetademy/shared/payments'
import type { CoursePayment, CoursePaymentInput, CoursePaymentType } from '@shigjetademy/shared/payments'

/** The Payment Settings fields as typed: amounts and days are text until they are checked */
export type PaymentFormValues = {
  type: CoursePaymentType
  amount: string
  currency: PaymentCurrency
  installments: { amount: string; days: string }[]
}

export type PaymentFormErrors = {
  amount?: string
  installments?: string
  rows: { amount?: string; days?: string }[]
}

export const NO_PAYMENT_ERRORS: PaymentFormErrors = { rows: [] }

const AMOUNT_MESSAGE = 'Enter an amount like 120 or 120.50.'

const DAYS_MESSAGE = 'Enter whole days, like 0 or 30.'

export const EMPTY_INSTALLMENT = { amount: '', days: '' }

type ToFormValuesParams = {
  payment: CoursePayment | undefined
  defaultCurrency: PaymentCurrency
}

/** The course's current terms as form fields; a new course starts free, in the organization's currency */
export const toPaymentFormValues = ({ payment, defaultCurrency }: ToFormValuesParams): PaymentFormValues => {
  const base: PaymentFormValues = { type: 'FREE', amount: '', currency: defaultCurrency, installments: [{ ...EMPTY_INSTALLMENT }] }
  if (!payment || payment.payment_type === 'FREE') return base
  if (payment.payment_type === 'CUSTOM') {
    return { ...base, type: 'CUSTOM', currency: payment.currency, installments: payment.installments.map((item) => ({ amount: fromMinorUnits(item.amount_minor), days: String(item.due_after_days) })) }
  }
  return { ...base, type: payment.payment_type, amount: fromMinorUnits(payment.amount_minor), currency: payment.currency }
}

type ToPaymentResult = { payment: CoursePaymentInput; errors?: undefined } | { payment?: undefined; errors: PaymentFormErrors }

/** The fields as the API takes them, or what is wrong with each */
export const toPaymentInput = (values: PaymentFormValues): ToPaymentResult => {
  if (values.type === 'FREE') return { payment: { payment_type: 'FREE' } }

  if (values.type === 'CUSTOM') {
    const rows = values.installments.map((item) => ({ amount_minor: toMinorUnits(item.amount), due_after_days: /^\d{1,4}$/.test(item.days.trim()) ? Number(item.days) : null }))
    const rowErrors = rows.map((row) => ({ amount: row.amount_minor === null ? AMOUNT_MESSAGE : undefined, days: row.due_after_days === null ? DAYS_MESSAGE : undefined }))
    if (rowErrors.some((row) => row.amount || row.days)) return { errors: { rows: rowErrors } }
    const parsed = coursePaymentSchema.safeParse({ payment_type: 'CUSTOM', currency: values.currency, installments: rows })
    if (!parsed.success) return { errors: { installments: parsed.error.issues[0]?.message ?? 'Check the installments.', rows: [] } }
    return { payment: parsed.data }
  }

  const amountMinor = toMinorUnits(values.amount)
  if (amountMinor === null) return { errors: { amount: AMOUNT_MESSAGE, rows: [] } }
  const parsed = coursePaymentSchema.safeParse({ payment_type: values.type, amount_minor: amountMinor, currency: values.currency })
  if (!parsed.success) return { errors: { amount: parsed.error.issues[0]?.message ?? AMOUNT_MESSAGE, rows: [] } }
  return { payment: parsed.data }
}
