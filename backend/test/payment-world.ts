import { prisma } from '@lib/prisma.ts'
import { issueInvoicesForEnrolment } from '@modules/payments/invoice-issuing.ts'
import { createCourse, createOrganization, createUser, loginAs } from './factories.ts'

export const TODAY = '2026-11-10'

/** An academy with a €100.00 one-time course and its group, a student with a login (Arta), a child without one (Besa) with their parent, another family's child and a payments admin; Arta and Besa are enrolled and invoiced */
export const createPaymentWorld = async () => {
  const owner = await createUser({ email: 'owner@oxford.test' })
  const accountant = await createUser({ email: 'accountant@oxford.test' })
  const registrar = await createUser({ email: 'registrar@oxford.test' })
  const parent = await createUser({ email: 'parent@family.test' })
  const otherParent = await createUser({ email: 'other@family.test' })
  const studentUser = await createUser({ email: 'arta@student.test' })
  const otherStudentUser = await createUser({ email: 'stranger@student.test' })
  const organization = await createOrganization({
    name: 'Oxford Academy',
    ownerId: owner.id,
    type: 'ACADEMY',
    members: [
      { userId: accountant.id, role: 'ADMIN', permissions: ['MANAGE_PAYMENTS'] },
      { userId: registrar.id, role: 'ADMIN', permissions: ['MANAGE_STUDENTS'] },
      { userId: parent.id, role: 'GUARDIAN' },
      { userId: otherParent.id, role: 'GUARDIAN' },
      { userId: studentUser.id, role: 'STUDENT' },
      { userId: otherStudentUser.id, role: 'STUDENT' },
    ],
  })
  const course = await createCourse({ organizationId: organization.id, name: 'Mathematics' })
  await prisma.coursePaymentPlan.create({ data: { course_id: course.id, version: 1, payment_type: 'ONE_TIME', amount_minor: 10_000, currency: 'EUR' } })
  const year = await prisma.academicYear.create({ data: { organization_id: organization.id, name: '2026–27', start_date: new Date('2026-09-01'), end_date: new Date('2027-06-30'), is_current: true } })
  const group = await prisma.group.create({ data: { organization_id: organization.id, course_id: course.id, name: 'Group A', academic_year_id: year.id } })
  const addStudent = (firstName: string, number: string, userId?: string) =>
    prisma.student.create({ data: { organization_id: organization.id, first_name: firstName, last_name: 'Gashi', student_number: number, user_id: userId } })
  const arta = await addStudent('Arta', 'STU-1', studentUser.id)
  const besa = await addStudent('Besa', 'STU-2')
  const stranger = await addStudent('Stranger', 'STU-3', otherStudentUser.id)
  const guardian = await prisma.guardian.create({ data: { organization_id: organization.id, first_name: 'Drita', last_name: 'Gashi', email: 'parent@family.test', user_id: parent.id } })
  const otherGuardian = await prisma.guardian.create({ data: { organization_id: organization.id, first_name: 'Other', last_name: 'Parent', email: 'other@family.test', user_id: otherParent.id } })
  await prisma.studentGuardian.createMany({
    data: [
      { guardian_id: guardian.id, student_id: arta.id, relationship: 'MOTHER' },
      { guardian_id: guardian.id, student_id: besa.id, relationship: 'MOTHER' },
      { guardian_id: otherGuardian.id, student_id: stranger.id, relationship: 'FATHER' },
    ],
  })
  const invoiceFor = async (studentId: string) => {
    const enrolment = await prisma.groupEnrolment.create({ data: { group_id: group.id, student_id: studentId, enrolled_on: new Date(TODAY) } })
    await prisma.$transaction((tx) => issueInvoicesForEnrolment({ tx, enrolmentId: enrolment.id, today: TODAY }))
    return prisma.invoice.findFirstOrThrow({ where: { student_id: studentId } })
  }
  const artaInvoice = await invoiceFor(arta.id)
  const besaInvoice = await invoiceFor(besa.id)
  const strangerInvoice = await invoiceFor(stranger.id)
  return { organization, owner, course, group, arta, besa, stranger, guardian, artaInvoice, besaInvoice, strangerInvoice, login: loginAs }
}

export type PaymentWorld = Awaited<ReturnType<typeof createPaymentWorld>>
