// What a course's payment terms say should be invoiced for one student, and when. Pure: the same terms, dates and withdrawal always give the same list, and the
// periods already invoiced are left to the unique period key, so running it twice issues nothing twice.
import { INSTALLMENT_ISSUE_LEAD_DAYS, PAYMENT_TERM_DAYS } from '@shigjetademy/shared/payments'
import type { CoursePayment } from '@shigjetademy/shared/payments'
import { addDays, toDate, toDay } from '@lib/calendar-day.ts'

/** A safety stop for a monthly plan on a very old enrolment: ten years of months */
const MAX_PERIODS = 120

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const

export type ScheduledInvoice = {
  /** What the invoice covers, so the same period is never invoiced twice: once:<year>, inst:<year>:<n>, m:<yyyy-mm>, y:<yyyy> */
  periodKey: string
  /** What follows the course and group name on the invoice, like "Installment 2 of 3" */
  label: string
  amountMinor: number
  currency: string
  /** The day it is issued, and the day it falls due */
  issueOn: string
  dueDate: string
  periodStart: string | null
  periodEnd: string | null
  installmentPosition: number | null
}

type GetInvoiceScheduleParams = {
  payment: CoursePayment
  enrolledOn: string
  /** The last day of the enrolment, or null while it goes on; nothing is issued from that day on */
  withdrawnOn: string | null
  /** The school year of the group, so a student who comes back next year is invoiced again */
  academicYearId: string
  today: string
}

/** The first day of the month after the one the day falls in */
const firstOfNextMonth = (day: string) => {
  const date = toDate(day)
  return toDay(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1)))
}

const lastOfMonth = (day: string) => addDays({ day: firstOfNextMonth(day), days: -1 })

/** The same day and month some years later; the 29th of February falls back to the 28th */
const addYears = ({ day, years }: { day: string; years: number }) => {
  const date = toDate(day)
  const year = date.getUTCFullYear() + years
  const lastDayOfMonth = new Date(Date.UTC(year, date.getUTCMonth() + 1, 0)).getUTCDate()
  return toDay(new Date(Date.UTC(year, date.getUTCMonth(), Math.min(date.getUTCDate(), lastDayOfMonth))))
}

const monthLabel = (day: string) => `${MONTH_NAMES[toDate(day).getUTCMonth()]} ${toDate(day).getUTCFullYear()}`

export const getInvoiceSchedule = ({ payment, enrolledOn, withdrawnOn, academicYearId, today }: GetInvoiceScheduleParams): ScheduledInvoice[] => {
  const isIssuable = (issueOn: string) => issueOn <= today && (withdrawnOn === null || issueOn < withdrawnOn)

  switch (payment.payment_type) {
    case 'FREE':
      return []
    case 'ONE_TIME':
      return [
        { periodKey: `once:${academicYearId}`, label: 'Course fee', amountMinor: payment.amount_minor, currency: payment.currency, issueOn: enrolledOn, dueDate: addDays({ day: enrolledOn, days: PAYMENT_TERM_DAYS }), periodStart: null, periodEnd: null, installmentPosition: null },
      ].filter((invoice) => isIssuable(invoice.issueOn))
    case 'CUSTOM':
      return payment.installments
        .map((item, index) => {
          const dueDate = addDays({ day: enrolledOn, days: item.due_after_days })
          const earliestIssue = addDays({ day: dueDate, days: -INSTALLMENT_ISSUE_LEAD_DAYS })
          return {
            periodKey: `inst:${academicYearId}:${index + 1}`,
            label: `Installment ${index + 1} of ${payment.installments.length}`,
            amountMinor: item.amount_minor,
            currency: payment.currency,
            issueOn: earliestIssue < enrolledOn ? enrolledOn : earliestIssue,
            dueDate,
            periodStart: null,
            periodEnd: null,
            installmentPosition: index + 1,
          }
        })
        .filter((invoice) => isIssuable(invoice.issueOn))
    case 'MONTHLY': {
      const invoices: ScheduledInvoice[] = []
      // The enrolment month is invoiced in full from the day of enrolment, then one on the 1st of each month after
      let start = enrolledOn
      for (let count = 0; count < MAX_PERIODS && isIssuable(start); count += 1) {
        invoices.push({ periodKey: `m:${start.slice(0, 7)}`, label: monthLabel(start), amountMinor: payment.amount_minor, currency: payment.currency, issueOn: start, dueDate: addDays({ day: start, days: PAYMENT_TERM_DAYS }), periodStart: start, periodEnd: lastOfMonth(start), installmentPosition: null })
        start = firstOfNextMonth(start)
      }
      return invoices
    }
    case 'YEARLY': {
      const invoices: ScheduledInvoice[] = []
      for (let year = 0; year < MAX_PERIODS; year += 1) {
        const start = addYears({ day: enrolledOn, years: year })
        if (!isIssuable(start)) break
        invoices.push({ periodKey: `y:${start.slice(0, 4)}`, label: `Year from ${start}`, amountMinor: payment.amount_minor, currency: payment.currency, issueOn: start, dueDate: addDays({ day: start, days: PAYMENT_TERM_DAYS }), periodStart: start, periodEnd: addDays({ day: addYears({ day: enrolledOn, years: year + 1 }), days: -1 }), installmentPosition: null })
      }
      return invoices
    }
    default: {
      const unhandled: never = payment
      return unhandled
    }
  }
}
