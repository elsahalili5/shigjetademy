// What a course asks of the students in it, and the invoices that follow. The course forms and the payment endpoints share these.
import { z } from 'zod'
import { MAX_AMOUNT_MINOR, PAYMENT_CURRENCIES } from './money.ts'
import type { PaymentCurrency } from './money.ts'

export const COURSE_PAYMENT_TYPES = ['FREE', 'ONE_TIME', 'MONTHLY', 'YEARLY', 'CUSTOM'] as const

export type CoursePaymentType = (typeof COURSE_PAYMENT_TYPES)[number]

export const MAX_INSTALLMENTS = 24

/** The longest an installment may fall due after enrolment */
export const MAX_DUE_AFTER_DAYS = 730

/** How long after a one-time, monthly or yearly invoice is issued it falls due */
export const PAYMENT_TERM_DAYS = 7

/** An installment is invoiced this many days before it falls due, but never before enrolment */
export const INSTALLMENT_ISSUE_LEAD_DAYS = 14

const amountSchema = z.number('Enter an amount.').int('Enter an amount.').min(1, 'Enter an amount above zero.').max(MAX_AMOUNT_MINOR, 'That amount is too large.')

const currencySchema = z.enum(PAYMENT_CURRENCIES, 'Choose a currency.')

export const installmentSchema = z.object({
  amount_minor: amountSchema,
  due_after_days: z.number('Enter the days after enrolment.').int('Enter whole days.').min(0, 'Enter zero or more days.').max(MAX_DUE_AFTER_DAYS, `Keep it within ${MAX_DUE_AFTER_DAYS} days.`),
})

export type CourseInstallment = z.infer<typeof installmentSchema>

/** How a course is paid for: nothing, one price once, a price each month or year, or installments the institution lays out itself */
export const coursePaymentSchema = z
  .discriminatedUnion('payment_type', [
    z.object({ payment_type: z.literal('FREE') }),
    z.object({ payment_type: z.enum(['ONE_TIME', 'MONTHLY', 'YEARLY']), amount_minor: amountSchema, currency: currencySchema }),
    z.object({ payment_type: z.literal('CUSTOM'), currency: currencySchema, installments: z.array(installmentSchema).min(1, 'Add at least one installment.').max(MAX_INSTALLMENTS, `Use at most ${MAX_INSTALLMENTS} installments.`) }),
  ])
  .refine((payment) => payment.payment_type !== 'CUSTOM' || payment.installments.length === new Set(payment.installments.map((item) => item.due_after_days)).size, {
    message: 'Two installments cannot fall due on the same day.',
    path: ['installments'],
  })

export type CoursePaymentInput = z.infer<typeof coursePaymentSchema>

/** A course's current payment terms as read back; the amount is in minor units */
export type CoursePayment =
  | { payment_type: 'FREE' }
  | { payment_type: 'ONE_TIME' | 'MONTHLY' | 'YEARLY'; amount_minor: number; currency: PaymentCurrency }
  | { payment_type: 'CUSTOM'; currency: PaymentCurrency; installments: CourseInstallment[] }

export const FREE_COURSE_PAYMENT: CoursePayment = { payment_type: 'FREE' }

export const INVOICE_STATUSES = ['OPEN', 'PAID', 'VOID'] as const

export type InvoiceStatus = (typeof INVOICE_STATUSES)[number]

/** An invoice as its student, their guardian and the school's staff read it */
export type Invoice = {
  id: string
  description: string
  amount_minor: number
  /** The part paid with the student's credit; the payer pays only amount_minor less this */
  credit_minor: number
  currency: PaymentCurrency
  /** A calendar day */
  due_date: string
  status: InvoiceStatus
  issued_at: string
  paid_at: string | null
  voided_at: string | null
  student: { id: string; first_name: string; last_name: string }
  course: { id: string; name: string }
  /** Open and past its due date */
  is_overdue: boolean
  /** A payment has been started and not yet confirmed */
  has_pending_payment: boolean
  /** What has been given back so far, in minor units; zero when nothing was */
  refunded_minor: number
  /** What staff can still refund on the invoice itself: its online payment, less refunds and what became the student's credit */
  refundable_minor: number
}

/** How the payer pays an invoice: a page to send them to, or the secret for the payment form shown inside our own page. Exactly one is set. */
export type CheckoutSession = {
  url: string | null
  client_secret: string | null
}

/** What was collected, given back and kept in one currency. The fee is the platform's, net of what refunds gave back; payable is what the institution is owed. */
export type PaymentTotals = {
  currency: PaymentCurrency
  collected_minor: number
  refunded_minor: number
  fee_minor: number
  payable_minor: number
}

export type PaymentsSummary = {
  totals: PaymentTotals[]
}

/** How many months back the platform's month by month view reaches, this month included */
export const PLATFORM_SUMMARY_MONTHS = 12

/** The platform's view: every institution's totals under the grand totals, and the last months one by one, newest first */
export type PlatformPaymentsSummary = PaymentsSummary & {
  organizations: Array<{ organization: { id: string; name: string }; totals: PaymentTotals[] }>
  /** One entry per calendar month (UTC), "2026-12", including months with nothing in them */
  months: Array<{ month: string; totals: PaymentTotals[] }>
}

export const LEDGER_KINDS = ['PAYMENT', 'REFUND'] as const

export type LedgerKind = (typeof LEDGER_KINDS)[number]

/** One money movement: a payment or a refund, with the fee split worked out when it happened. A refund's amounts are negative. */
export type PaymentTransaction = {
  id: string
  kind: LedgerKind
  gross_minor: number
  fee_minor: number
  net_minor: number
  fee_rate_bps: number
  currency: PaymentCurrency
  created_at: string
  description: string
  organization: { id: string; name: string }
  student: { id: string; first_name: string; last_name: string }
  /** Who paid, when a login did */
  payer: { first_name: string; last_name: string } | null
}

export const TRANSACTIONS_PAGE_SIZE = 50

/** Days a student keeps full access after an invoice falls due; from the day after, their access is suspended until it is paid */
export const PAYMENT_GRACE_DAYS = 30

/** The code a refused request carries while the student's access is suspended, so the app can show why */
export const ACCESS_SUSPENDED_CODE = 'PAYMENT_OVERDUE'

export const STUDENT_ACCESS_STATUSES = ['ACTIVE', 'GRACE', 'SUSPENDED', 'OVERDUE'] as const

/**
 * ACTIVE: nothing overdue. GRACE: an invoice is overdue and still within the grace period. SUSPENDED: one is past it.
 * OVERDUE: an invoice is overdue in a public organization, where access is never suspended or restricted, however long it stays unpaid.
 */
export type StudentAccessStatus = (typeof STUDENT_ACCESS_STATUSES)[number]

/** An amount in one currency */
export type MoneyAmount = {
  amount_minor: number
  currency: PaymentCurrency
}

/** Where a student stands with their payments, for the student, their guardians and the school's staff */
export type StudentAccess = {
  status: StudentAccessStatus
  /** Every open invoice, overdue or not, summed per currency */
  outstanding: MoneyAmount[]
  /** The overdue part of it */
  overdue: MoneyAmount[]
  /** The due date of the oldest unpaid invoice, a calendar day; null with nothing overdue */
  overdue_since: string | null
  /** The first calendar day access is (or was) suspended for that invoice; null with nothing overdue, and always null in a public organization */
  suspends_on: string | null
  /** When the suspension was recorded; null while not suspended */
  suspended_at: string | null
}

/** A student with an overdue invoice, on the staff's payments page */
export type OverdueStudent = StudentAccess & {
  status: Exclude<StudentAccessStatus, 'ACTIVE'>
  student: { id: string; first_name: string; last_name: string; student_number: string }
}

/** The family is reminded this many days before an invoice falls due */
export const REMINDER_DAYS_BEFORE_DUE = 3

/** And again this many days after, if it is still unpaid */
export const REMINDER_DAYS_AFTER_DUE = 3

/** A student's credit in one currency at their school: what they had paid for a course they moved away from, kept for their next invoices for any course there */
export type StudentCreditBalance = {
  amount_minor: number
  currency: PaymentCurrency
}

/** A student with credit, for the school's Credit list */
export type StudentWithCredit = StudentCreditBalance & {
  student: { id: string; first_name: string; last_name: string; student_number: string }
}

/** What a credit refund gave back; a part the provider refused stays as credit */
export type CreditRefundResult = {
  refunded_minor: number
  failed_minor: number
}

/** One paid invoice whose billing period is still running when the student moves: what it was for, how much of its period is left, and the credit that gives */
export type MovableCreditLine = {
  invoice_id: string
  description: string
  amount_minor: number
  /** The days the invoice pays for, first and last included */
  period_start: string
  period_end: string
  total_days: number
  /** The days after the move to the end of the period */
  unused_days: number
  /** The unused share of the invoice, less what was refunded or turned into credit from it before */
  credit_minor: number
}

/** What a move to another course can carry over as credit: only the unused part of billing periods still running, never months already over */
export type MovableCredit = {
  amount_minor: number
  currency: PaymentCurrency
  lines: MovableCreditLine[]
}
