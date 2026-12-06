// A course's payment terms are kept as numbered versions, so an invoice can always point at the terms it was issued under. The highest version is the current one.
import type { Prisma } from '@generated/prisma/client.ts'
import { isPaymentCurrency } from '@shigjetademy/shared/money'
import type { CoursePayment, CoursePaymentInput } from '@shigjetademy/shared/payments'
import { FREE_COURSE_PAYMENT } from '@shigjetademy/shared/payments'
import { HttpError } from '@lib/httpError.ts'
import { allowsStudentPayments, getBillingModel } from './organization-billing.ts'

export const planSelect = {
  id: true,
  version: true,
  payment_type: true,
  amount_minor: true,
  currency: true,
  installments: { orderBy: { position: 'asc' }, select: { amount_minor: true, due_after_days: true } },
} as const satisfies Prisma.CoursePaymentPlanSelect

export type StoredPlan = Prisma.CoursePaymentPlanGetPayload<{ select: typeof planSelect }>

/** What a course selects to read its current terms back: the newest version only */
export const currentPlanSelect = { orderBy: { version: 'desc' }, take: 1, select: planSelect } as const satisfies Prisma.Course$payment_plansArgs

const toCurrency = (value: string | null) => {
  if (value === null || !isPaymentCurrency(value)) throw new Error(`Unsupported currency ${String(value)}`)
  return value
}

/** The plan as the API reads it; a course with no plan, or a free one, is free */
export const toCoursePayment = (plan: StoredPlan | undefined | null): CoursePayment => {
  if (!plan || plan.payment_type === 'FREE') return FREE_COURSE_PAYMENT
  if (plan.payment_type === 'CUSTOM') return { payment_type: 'CUSTOM', currency: toCurrency(plan.currency), installments: plan.installments }
  if (plan.amount_minor === null) throw new Error(`Plan ${plan.id} has no amount`)
  return { payment_type: plan.payment_type, amount_minor: plan.amount_minor, currency: toCurrency(plan.currency) }
}

/** Installments in the order they fall due, which is the order they are invoiced in */
const normalise = (payment: CoursePaymentInput): CoursePayment =>
  payment.payment_type === 'CUSTOM' ? { ...payment, installments: payment.installments.toSorted((a, b) => a.due_after_days - b.due_after_days) } : payment

const isSame = ({ a, b }: { a: CoursePayment; b: CoursePayment }) => JSON.stringify(a) === JSON.stringify(b)

type SaveCoursePaymentParams = {
  tx: Prisma.TransactionClient
  organizationId: string
  courseId: string
  payment: CoursePaymentInput
}

/** Makes the payment terms the course's current ones. The same terms again change nothing; changed terms are a new version, and invoices already issued keep the old. */
export const saveCoursePayment = async ({ tx, organizationId, courseId, payment }: SaveCoursePaymentParams) => {
  const wanted = normalise(payment)
  if (wanted.payment_type !== 'FREE' && !allowsStudentPayments(await getBillingModel({ db: tx, organizationId }))) {
    throw new HttpError(403, 'This organization doesn’t take student payments, so its courses stay free.')
  }
  const latest = await tx.coursePaymentPlan.findFirst({ where: { course_id: courseId }, orderBy: { version: 'desc' }, select: planSelect })
  if (isSame({ a: toCoursePayment(latest), b: wanted })) return
  // A first free setting needs no row: a course with none is free
  if (!latest && wanted.payment_type === 'FREE') return
  await tx.coursePaymentPlan.create({
    data: {
      course_id: courseId,
      version: (latest?.version ?? 0) + 1,
      payment_type: wanted.payment_type,
      amount_minor: 'amount_minor' in wanted ? wanted.amount_minor : null,
      currency: 'currency' in wanted ? wanted.currency : null,
      installments: wanted.payment_type === 'CUSTOM' ? { create: wanted.installments.map((item, index) => ({ position: index + 1, amount_minor: item.amount_minor, due_after_days: item.due_after_days })) } : undefined,
    },
  })
}
