// A school's money in one place: what students paid, what was given back, the platform's fee and the school's own expenses. The records page, its export and the expense
// forms share these.
import { z } from 'zod'
import { MAX_AMOUNT_MINOR, PAYMENT_CURRENCIES } from './money.ts'
import type { PaymentCurrency } from './money.ts'

export const EXPENSE_CATEGORIES = ['RENT', 'SALARIES', 'SUPPLIES', 'UTILITIES', 'MARKETING', 'OTHER'] as const

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

const daySchema = z.string().regex(DAY_PATTERN, 'Choose a date.')

export const expenseSchema = z.object({
  incurred_on: daySchema,
  category: z.enum(EXPENSE_CATEGORIES, 'Choose a category.'),
  description: z.string().trim().min(1, 'Describe the expense.').max(200, 'Keep it within 200 characters.'),
  supplier: z.string().trim().max(120, 'Keep it within 120 characters.').default(''),
  amount_minor: z.number('Enter an amount.').int('Enter an amount.').min(1, 'Enter an amount above zero.').max(MAX_AMOUNT_MINOR, 'That amount is too large.'),
  currency: z.enum(PAYMENT_CURRENCIES, 'Choose a currency.'),
})

export type ExpenseInput = z.input<typeof expenseSchema>

export const recordsRangeSchema = z.object({ from: daySchema, to: daySchema })

export type RecordsRange = z.infer<typeof recordsRangeSchema>

export const RECORD_KINDS = ['PAYMENT', 'REFUND', 'EXPENSE'] as const

export type RecordKind = (typeof RECORD_KINDS)[number]

/** One line of the records. net_minor is what it did to the school's money: a payment is what the school keeps after the fee, a refund and an expense are negative. */
export type RecordEntry = {
  id: string
  kind: RecordKind
  /** A calendar day */
  date: string
  description: string
  /** The student for a payment or refund, the supplier for an expense */
  party: string | null
  category: ExpenseCategory | null
  currency: PaymentCurrency
  gross_minor: number
  fee_minor: number
  net_minor: number
  /** An expense taken back: kept on record, counted nowhere */
  is_voided: boolean
}

export type RecordTotals = {
  currency: PaymentCurrency
  collected_minor: number
  refunded_minor: number
  fee_minor: number
  expenses_minor: number
  /** What the school kept: collected less refunds and the fee, less its expenses */
  result_minor: number
}

export type FinancialRecords = {
  totals: RecordTotals[]
  entries: RecordEntry[]
}

export type Expense = {
  id: string
  incurred_on: string
  category: ExpenseCategory
  description: string
  supplier: string
  amount_minor: number
  currency: PaymentCurrency
  is_voided: boolean
}

/** The most lines one page of records returns */
export const MAX_RECORD_ENTRIES = 1000
