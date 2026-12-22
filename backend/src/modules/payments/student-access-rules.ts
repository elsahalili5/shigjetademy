// Where a student stands with their payments, worked out from their open invoices and the organization's calendar day. Pure: no database.
import type { PaymentCurrency } from '@shigjetademy/shared/money'
import { PAYMENT_GRACE_DAYS } from '@shigjetademy/shared/payments'
import type { MoneyAmount, StudentAccess } from '@shigjetademy/shared/payments'
import { addDays } from '@lib/calendar-day.ts'

export type OpenInvoiceAmount = {
  /** A calendar day */
  due_date: string
  amount_minor: number
  currency: PaymentCurrency
}

const sumByCurrency = (invoices: OpenInvoiceAmount[]): MoneyAmount[] => {
  const totals = new Map<PaymentCurrency, number>()
  for (const invoice of invoices) totals.set(invoice.currency, (totals.get(invoice.currency) ?? 0) + invoice.amount_minor)
  return [...totals].map(([currency, amount_minor]) => ({ currency, amount_minor }))
}

/** The first day without access for an invoice due on this day: the grace period runs the 30 days after the due date */
export const getSuspensionDay = (dueDate: string) => addDays({ day: dueDate, days: PAYMENT_GRACE_DAYS + 1 })

type GetStudentAccessParams = {
  openInvoices: OpenInvoiceAmount[]
  /** The organization's calendar day */
  today: string
  /** When a suspension was recorded, if one is */
  suspendedAt: Date | null
  /** A public organization: nobody in it is ever suspended or restricted over unpaid invoices. Required, so every caller decides. */
  isPublic: boolean
}

type GetStatusParams = {
  overdueSince: string | null
  /** Null in a public organization, which never suspends */
  suspendsOn: string | null
  today: string
}

const getStatus = ({ overdueSince, suspendsOn, today }: GetStatusParams): StudentAccess['status'] => {
  if (overdueSince === null) return 'ACTIVE'
  if (suspendsOn === null) return 'OVERDUE'
  return today >= suspendsOn ? 'SUSPENDED' : 'GRACE'
}

/**
 * Overdue from the day after the due date, suspended from the 31st day after it, and back to active once nothing is left overdue.
 * In a public organization an overdue student is only ever OVERDUE: never in a grace period that ends, never suspended.
 */
export const getStudentAccess = ({ openInvoices, today, suspendedAt, isPublic }: GetStudentAccessParams): StudentAccess => {
  const overdue = openInvoices.filter((invoice) => invoice.due_date < today)
  const overdueSince = overdue.map((invoice) => invoice.due_date).toSorted()[0] ?? null
  const suspendsOn = overdueSince && !isPublic ? getSuspensionDay(overdueSince) : null
  const status = getStatus({ overdueSince, suspendsOn, today })
  return {
    status,
    outstanding: sumByCurrency(openInvoices),
    overdue: sumByCurrency(overdue),
    overdue_since: overdueSince,
    suspends_on: suspendsOn,
    suspended_at: status === 'SUSPENDED' ? (suspendedAt?.toISOString() ?? null) : null,
  }
}
