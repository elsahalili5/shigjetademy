import { prisma } from '@lib/prisma.ts'
import { createCourse, createOrganization, createUser } from './factories.ts'

type AddInvoiceParams = {
  organizationId: string
  studentId: string
  courseId: string
  groupId: string
  enrolmentId: string
  planId: string
  periodKey?: string
  amountMinor?: number
}

export const addInvoice = ({ organizationId, studentId, courseId, groupId, enrolmentId, planId, periodKey = 'once:test', amountMinor = 10_000 }: AddInvoiceParams) =>
  prisma.invoice.create({
    data: {
      organization_id: organizationId,
      student_id: studentId,
      course_id: courseId,
      group_id: groupId,
      enrolment_id: enrolmentId,
      plan_id: planId,
      period_key: periodKey,
      description: 'Mathematics',
      amount_minor: amountMinor,
      currency: 'EUR',
      due_date: new Date('2026-11-10'),
      terms: { payment_type: 'ONE_TIME', amount_minor: amountMinor, currency: 'EUR' },
    },
  })

/** An organization with one course on a €100.00 one-time plan, a group, an enrolled student and the invoice for it; nothing paid yet */
export const createPaymentFixture = async () => {
  const owner = await createUser({ email: 'owner@oxford.test' })
  const organization = await createOrganization({ name: 'Oxford Academy', ownerId: owner.id, type: 'ACADEMY' })
  const course = await createCourse({ organizationId: organization.id, name: 'Mathematics' })
  const plan = await prisma.coursePaymentPlan.create({ data: { course_id: course.id, version: 1, payment_type: 'ONE_TIME', amount_minor: 10_000, currency: 'EUR' } })
  const year = await prisma.academicYear.create({ data: { organization_id: organization.id, name: '2026–27', start_date: new Date('2026-09-01'), end_date: new Date('2027-06-30'), is_current: true } })
  const group = await prisma.group.create({ data: { organization_id: organization.id, course_id: course.id, name: 'Group A', academic_year_id: year.id } })
  const student = await prisma.student.create({ data: { organization_id: organization.id, first_name: 'Arta', last_name: 'Gashi', student_number: 'STU-0001' } })
  const enrolment = await prisma.groupEnrolment.create({ data: { group_id: group.id, student_id: student.id, enrolled_on: new Date('2026-09-01') } })
  const invoice = await addInvoice({ organizationId: organization.id, studentId: student.id, courseId: course.id, groupId: group.id, enrolmentId: enrolment.id, planId: plan.id })
  return { owner, organization, course, plan, group, student, enrolment, invoice }
}
