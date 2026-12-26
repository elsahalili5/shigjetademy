import { EXPENSE_CATEGORIES } from '@shigjetademy/shared/financial-records'
import type { Expense, ExpenseCategory, ExpenseInput, RecordEntry } from '@shigjetademy/shared/financial-records'
import { PAYMENT_CURRENCIES, fromMinorUnits, toMinorUnits } from '@shigjetademy/shared/money'
import type { PaymentCurrency } from '@shigjetademy/shared/money'
import { localized } from '#/lib/i18n'

export const EXPENSE_CATEGORY_LABELS = localized({
  en: {
    RENT: 'Rent',
    SALARIES: 'Salaries',
    SUPPLIES: 'Supplies',
    UTILITIES: 'Utilities',
    MARKETING: 'Marketing',
    OTHER: 'Other',
  } satisfies Record<ExpenseCategory, string>,
  sq: {
    RENT: "Qiraja",
    SALARIES: "Pagat",
    SUPPLIES: "Furnizimet",
    UTILITIES: "Shërbimet komunale",
    MARKETING: "Marketingu",
    OTHER: "Tjetër",
  },
})

export type ExpenseFormValues = {
  incurredOn: string
  category: ExpenseCategory
  description: string
  supplier: string
  amount: string
  currency: PaymentCurrency
}

export type ExpenseFormErrors = Partial<Record<keyof ExpenseFormValues, string>>

type GetEmptyExpenseParams = {
  today: string
  currency: PaymentCurrency
}

export const getEmptyExpense = ({ today, currency }: GetEmptyExpenseParams): ExpenseFormValues => ({ incurredOn: today, category: EXPENSE_CATEGORIES[0], description: '', supplier: '', amount: '', currency })

export const toExpenseForm = (expense: Expense): ExpenseFormValues => ({
  incurredOn: expense.incurred_on,
  category: expense.category,
  description: expense.description,
  supplier: expense.supplier,
  amount: fromMinorUnits(expense.amount_minor),
  currency: expense.currency,
})

const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value)

/** The form's values as what the server takes, or what is wrong with each field */
export const readExpenseForm = (values: ExpenseFormValues): { input: ExpenseInput } | { errors: ExpenseFormErrors } => {
  const errors: ExpenseFormErrors = {}
  const amountMinor = toMinorUnits(values.amount)
  if (!isDay(values.incurredOn)) errors.incurredOn = 'Choose a date.'
  if (!values.description.trim()) errors.description = 'Describe the expense.'
  if (amountMinor === null || amountMinor < 1) errors.amount = 'Enter an amount above zero, like 120.50.'
  if (!PAYMENT_CURRENCIES.includes(values.currency)) errors.currency = 'Choose a currency.'
  if (Object.keys(errors).length > 0 || amountMinor === null) return { errors }
  return { input: { incurred_on: values.incurredOn, category: values.category, description: values.description.trim(), supplier: values.supplier.trim(), amount_minor: amountMinor, currency: values.currency } }
}

/** An expense line of the records as the expense it is, for editing; a payment or a refund is not one */
export const toExpenseFromEntry = (entry: RecordEntry): Expense | null => {
  if (entry.kind !== 'EXPENSE' || entry.category === null) return null
  return { id: entry.id, incurred_on: entry.date, category: entry.category, description: entry.description, supplier: entry.party ?? '', amount_minor: -entry.gross_minor, currency: entry.currency, is_voided: entry.is_voided }
}
