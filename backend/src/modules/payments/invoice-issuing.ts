// Turns a student's enrolment and the course's current payment terms into invoices. Called when a student is enrolled and every day for everyone still enrolled, and
// safe to repeat: an invoice is identified by its student, course and period, so a period is never invoiced twice. An invoice, once issued, is never rewritten.
import type { Prisma } from '@generated/prisma/client.ts'
import type { CoursePayment } from '@shigjetademy/shared/payments'
import { toDate, toDay } from '@lib/calendar-day.ts'
import { getOrganizationToday } from '@lib/current-period.ts'
import { prisma } from '@lib/prisma.ts'
import { NotificationEvents } from '@modules/notifications/notification-events.ts'
import { planSelect, toCoursePayment } from './course-payment-plans.ts'
import { getInvoiceSchedule } from './invoice-schedule.ts'
import { allowsStudentPayments, getBillingModel } from './organization-billing.ts'
import { applyCredit } from './student-credit.ts'

type IssueForEnrolmentParams = {
  tx: Prisma.TransactionClient
  enrolmentId: string
  /** The organization's calendar day */
  today: string
}

/** What the invoice keeps of the terms it was issued under, so they can be shown as they were even after the course changes */
const toTermsSnapshot = ({ payment, version }: { payment: CoursePayment; version: number }): Prisma.InputJsonValue => ({ plan_version: version, ...payment })

/** Issues the invoices this enrolment is owed up to today and returns the new ones. Nothing is issued for a free course, an organization that takes no student payments, an archived group or student, or from the day the student left. */
export const issueInvoicesForEnrolment = async ({ tx, enrolmentId, today }: IssueForEnrolmentParams) => {
  const enrolment = await tx.groupEnrolment.findUnique({
    where: { id: enrolmentId },
    select: {
      id: true,
      student_id: true,
      enrolled_on: true,
      withdrawn_on: true,
      student: { select: { status: true } },
      group: { select: { id: true, name: true, status: true, organization_id: true, academic_year_id: true, course: { select: { id: true, name: true } } } },
    },
  })
  if (!enrolment || enrolment.group.status === 'ARCHIVED' || enrolment.student.status === 'ARCHIVED') return []
  const { group } = enrolment
  if (!allowsStudentPayments(await getBillingModel({ db: tx, organizationId: group.organization_id }))) return []

  const plan = await tx.coursePaymentPlan.findFirst({ where: { course_id: group.course.id }, orderBy: { version: 'desc' }, select: planSelect })
  if (!plan) return []
  const payment = toCoursePayment(plan)
  const schedule = getInvoiceSchedule({ payment, enrolledOn: toDay(enrolment.enrolled_on), withdrawnOn: enrolment.withdrawn_on && toDay(enrolment.withdrawn_on), academicYearId: group.academic_year_id, today })
  if (schedule.length === 0) return []

  const issued = await tx.invoice.findMany({ where: { student_id: enrolment.student_id, course_id: group.course.id, period_key: { in: schedule.map((item) => item.periodKey) } }, select: { period_key: true } })
  const issuedKeys = new Set(issued.map((invoice) => invoice.period_key))
  const missing = schedule.filter((item) => !issuedKeys.has(item.periodKey))
  if (missing.length === 0) return []

  const terms = toTermsSnapshot({ payment, version: plan.version })
  const created = await tx.invoice.createManyAndReturn({
    data: missing.map((item) => ({
      organization_id: group.organization_id,
      student_id: enrolment.student_id,
      course_id: group.course.id,
      group_id: group.id,
      enrolment_id: enrolment.id,
      plan_id: plan.id,
      period_key: item.periodKey,
      description: `${group.course.name} · ${group.name} · ${item.label}`,
      amount_minor: item.amountMinor,
      currency: item.currency,
      due_date: toDate(item.dueDate),
      period_start: item.periodStart ? toDate(item.periodStart) : null,
      period_end: item.periodEnd ? toDate(item.periodEnd) : null,
      installment_position: item.installmentPosition,
      terms,
    })),
    skipDuplicates: true,
    select: { id: true, student_id: true, organization_id: true, course_id: true, description: true, amount_minor: true, currency: true, due_date: true },
  })
  // The student's credit pays first; the family hears only of what is left to pay
  const credit = await applyCredit({ tx, invoices: created })
  const toPay = created.map((invoice) => ({ ...invoice, dueMinor: invoice.amount_minor - (credit.get(invoice.id) ?? 0) })).filter((invoice) => invoice.dueMinor > 0)
  await NotificationEvents.invoiceIssued({
    tx,
    organizationId: group.organization_id,
    invoices: toPay.map((invoice) => ({ id: invoice.id, studentId: invoice.student_id, description: invoice.description, amountMinor: invoice.dueMinor, currency: invoice.currency, dueDate: toDay(invoice.due_date) })),
  })
  return created
}

/** The daily run, and the run when a course's terms are saved (for that course only): every active enrolment of a course with a paid plan, in its own transaction so one failure leaves the others issued. Returns how many invoices it issued. */
export const issueDueInvoices = async ({ courseId }: { courseId?: string } = {}) => {
  const enrolments = await prisma.groupEnrolment.findMany({
    where: {
      withdrawn_on: null,
      student: { status: 'ACTIVE' },
      group: { status: 'ACTIVE', course_id: courseId, course: { payment_plans: { some: { payment_type: { not: 'FREE' } } } } },
    },
    // A fixed order, so a student's credit always pays their invoices the same way, oldest enrolment first
    orderBy: [{ enrolled_on: 'asc' }, { id: 'asc' }],
    select: { id: true, group: { select: { organization_id: true } } },
  })
  const todayByOrganization = new Map<string, string>()
  let issuedCount = 0
  for (const enrolment of enrolments) {
    try {
      const organizationId = enrolment.group.organization_id
      const today = todayByOrganization.get(organizationId) ?? (await getOrganizationToday({ db: prisma, organizationId }))
      todayByOrganization.set(organizationId, today)
      const created = await prisma.$transaction((tx) => issueInvoicesForEnrolment({ tx, enrolmentId: enrolment.id, today }))
      issuedCount += created.length
    } catch (error) {
      console.error(`Issuing invoices for enrolment ${enrolment.id} failed`, error)
    }
  }
  return issuedCount
}
