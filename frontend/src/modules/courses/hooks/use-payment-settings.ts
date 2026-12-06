import { useState } from 'react'
import type { PaymentCurrency } from '@shigjetademy/shared/money'
import type { CoursePayment } from '@shigjetademy/shared/payments'
import { EMPTY_INSTALLMENT, NO_PAYMENT_ERRORS, toPaymentFormValues, toPaymentInput } from '../utils/payment-form'
import type { PaymentFormErrors, PaymentFormValues } from '../utils/payment-form'

type UsePaymentSettingsParams = {
  payment: CoursePayment | undefined
  defaultCurrency: PaymentCurrency
}

/** The Payment Settings fields of the course form: their values and what is wrong with them. validate() gives the terms for the API, or shows the errors and gives none. */
export function usePaymentSettings({ payment, defaultCurrency }: UsePaymentSettingsParams) {
  const [values, setValues] = useState<PaymentFormValues>(() => toPaymentFormValues({ payment, defaultCurrency }))
  const [errors, setErrors] = useState<PaymentFormErrors>(NO_PAYMENT_ERRORS)

  const change = (changes: Partial<PaymentFormValues>) => {
    setValues((current) => ({ ...current, ...changes }))
    setErrors(NO_PAYMENT_ERRORS)
  }

  const changeInstallment = ({ index, changes }: { index: number; changes: Partial<PaymentFormValues['installments'][number]> }) =>
    change({ installments: values.installments.map((item, position) => (position === index ? { ...item, ...changes } : item)) })

  const addInstallment = () => change({ installments: [...values.installments, { ...EMPTY_INSTALLMENT }] })

  const removeInstallment = (index: number) => change({ installments: values.installments.filter((_, position) => position !== index) })

  const validate = () => {
    const result = toPaymentInput(values)
    setErrors(result.errors ?? NO_PAYMENT_ERRORS)
    return result.payment ?? null
  }

  return { values, errors, change, changeInstallment, addInstallment, removeInstallment, validate }
}
