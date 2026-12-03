import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createCourse, createOrganization, createUser, loginAs } from '../../../test/factories.ts'
import { issueDueInvoices } from './invoice-issuing.ts'

// Enrolling a student, and each day after, issues the invoices the course's payment terms call for
let organizationId: string
let courseId: string
let groupId: string
let artaId: string
let besaId: string
let ownerAuth: string

const path = (route: string) => `/api/organizations/${organizationId}/${route}`

const setPayment = (payment: unknown) =>
  request(app)
    .put(path(`courses/${courseId}`))
    .set('Authorization', ownerAuth)
    .send({ name: 'Mathematics', code: '', description: '', level: 'B2', department_id: departmentId, payment })

let departmentId: string

const enrol = async (studentId: string) => request(app).post(path(`groups/${groupId}/enrolments`)).set('Authorization', ownerAuth).send({ student_id: studentId })

const invoicesOf = (studentId: string) => prisma.invoice.findMany({ where: { student_id: studentId }, orderBy: [{ due_date: 'asc' }, { period_key: 'asc' }] })

const ONE_TIME = { payment_type: 'ONE_TIME', amount_minor: 12_000, currency: 'EUR' }

const CUSTOM = {
  payment_type: 'CUSTOM',
  currency: 'EUR',
  installments: [
    { amount_minor: 5_000, due_after_days: 0 },
    { amount_minor: 5_000, due_after_days: 60 },
  ],
}

const setDay = (day: string) => vi.setSystemTime(new Date(`${day}T10:00:00.000Z`))

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  setDay('2026-11-10')
  const owner = await createUser({ email: 'owner@oxford.test' })
  const parent = await createUser({ email: 'parent@family.test' })
  const studentUser = await createUser({ email: 'arta@student.test' })
  organizationId = (
    await createOrganization({
      name: 'Oxford Academy',
      ownerId: owner.id,
      type: 'ACADEMY',
      members: [
        { userId: parent.id, role: 'GUARDIAN' },
        { userId: studentUser.id, role: 'STUDENT' },
      ],
    })
  ).id
  ownerAuth = await loginAs('owner@oxford.test')
  const course = await createCourse({ organizationId, name: 'Mathematics' })
  courseId = course.id
  departmentId = course.department_id
  const year = await prisma.academicYear.create({ data: { organization_id: organizationId, name: '2026–27', start_date: new Date('2026-09-01'), end_date: new Date('2027-06-30'), is_current: true } })
  groupId = (await prisma.group.create({ data: { organization_id: organizationId, course_id: courseId, name: 'Group A', academic_year_id: year.id } })).id
  artaId = (await prisma.student.create({ data: { organization_id: organizationId, first_name: 'Arta', last_name: 'Gashi', student_number: 'STU-1', user_id: studentUser.id } })).id
  // A child too young for an account: no login of their own, reached through the parent
  besaId = (await prisma.student.create({ data: { organization_id: organizationId, first_name: 'Besa', last_name: 'Gashi', student_number: 'STU-2' } })).id
  const guardian = await prisma.guardian.create({ data: { organization_id: organizationId, first_name: 'Drita', last_name: 'Gashi', email: 'parent@family.test', user_id: parent.id } })
  await prisma.studentGuardian.createMany({
    data: [
      { guardian_id: guardian.id, student_id: artaId, relationship: 'MOTHER' },
      { guardian_id: guardian.id, student_id: besaId, relationship: 'MOTHER' },
    ],
  })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('issuing invoices when a student is enrolled', () => {
  it('issues nothing for a course with no payment settings, and enrols as before', async () => {
    const response = await enrol(artaId)

    expect(response.status).toBe(201)
    expect(await prisma.invoice.count()).toBe(0)
  })

  it('issues nothing for a course set to free', async () => {
    await setPayment({ payment_type: 'FREE' })
    await enrol(artaId)

    expect(await prisma.invoice.count()).toBe(0)
  })

  it('issues the one-time invoice at enrolment, due a week later, with the terms it was issued under', async () => {
    await setPayment(ONE_TIME)
    await enrol(artaId)

    const [invoice] = await invoicesOf(artaId)
    expect(invoice).toMatchObject({ organization_id: organizationId, course_id: courseId, group_id: groupId, amount_minor: 12_000, currency: 'EUR', status: 'OPEN', description: 'Mathematics · Group A · Course fee' })
    expect(invoice?.due_date.toISOString().slice(0, 10)).toBe('2026-11-17')
    expect(invoice?.terms).toMatchObject({ plan_version: 1, payment_type: 'ONE_TIME', amount_minor: 12_000 })
  })

  it('issues only the first custom installment at enrolment, and the next two weeks before it falls due', async () => {
    await setPayment(CUSTOM)
    await enrol(artaId)
    expect((await invoicesOf(artaId)).map((invoice) => invoice.installment_position)).toEqual([1])

    setDay('2027-01-02')
    await issueDueInvoices()
    expect((await invoicesOf(artaId)).map((invoice) => [invoice.installment_position, invoice.due_date.toISOString().slice(0, 10)])).toEqual([
      [1, '2026-11-10'],
      [2, '2027-01-09'],
    ])
  })

  it('issues the enrolment month for a monthly course, then one each month from the daily run', async () => {
    await setPayment({ payment_type: 'MONTHLY', amount_minor: 4_500, currency: 'USD' })
    await enrol(artaId)
    expect((await invoicesOf(artaId)).map((invoice) => invoice.period_key)).toEqual(['m:2026-11'])

    setDay('2026-12-01')
    await issueDueInvoices()
    setDay('2027-01-01')
    await issueDueInvoices()

    expect((await invoicesOf(artaId)).map((invoice) => invoice.period_key)).toEqual(['m:2026-11', 'm:2026-12', 'm:2027-01'])
  })

  it('issues a yearly invoice at enrolment and on the anniversary', async () => {
    await setPayment({ payment_type: 'YEARLY', amount_minor: 90_000, currency: 'GBP' })
    await enrol(artaId)
    setDay('2027-11-10')
    await issueDueInvoices()

    expect((await invoicesOf(artaId)).map((invoice) => invoice.period_key)).toEqual(['y:2026', 'y:2027'])
  })

  it('does not issue twice when the daily run repeats or runs at once', async () => {
    await setPayment(ONE_TIME)
    await enrol(artaId)

    await issueDueInvoices()
    await Promise.all([issueDueInvoices(), issueDueInvoices()])

    expect(await prisma.invoice.count()).toBe(1)
  })

  it('invoices each student on their own, with a separate invoice for a child without a login', async () => {
    await setPayment(ONE_TIME)
    await enrol(artaId)
    await enrol(besaId)

    expect(await invoicesOf(artaId)).toHaveLength(1)
    expect(await invoicesOf(besaId)).toHaveLength(1)
  })

  it('prices each course on its own', async () => {
    const physics = await createCourse({ organizationId, name: 'Physics' })
    const year = await prisma.academicYear.findFirstOrThrow({ where: { organization_id: organizationId } })
    const physicsGroup = await prisma.group.create({ data: { organization_id: organizationId, course_id: physics.id, name: 'Physics A', academic_year_id: year.id } })
    await setPayment(ONE_TIME)
    await prisma.coursePaymentPlan.create({ data: { course_id: physics.id, version: 1, payment_type: 'MONTHLY', amount_minor: 3_000, currency: 'CHF' } })

    await enrol(artaId)
    await request(app).post(path(`groups/${physicsGroup.id}/enrolments`)).set('Authorization', ownerAuth).send({ student_id: artaId })

    const invoices = await invoicesOf(artaId)
    expect(invoices.map((invoice) => [invoice.course_id === courseId ? 'maths' : 'physics', invoice.amount_minor, invoice.currency]).sort()).toEqual([
      ['maths', 12_000, 'EUR'],
      ['physics', 3_000, 'CHF'],
    ])
  })

  it('issues nothing for an organization that only pays a subscription', async () => {
    await setPayment(ONE_TIME)
    await prisma.organizationBilling.create({ data: { organization_id: organizationId, billing_model: 'SUBSCRIPTION' } })
    await enrol(artaId)

    expect(await prisma.invoice.count()).toBe(0)
  })

  it('tells the student and their parent about each new invoice, once', async () => {
    await setPayment(ONE_TIME)
    await enrol(artaId)
    await issueDueInvoices()

    const notifications = await prisma.notification.findMany({ where: { type: 'INVOICE_ISSUED' }, include: { membership: { include: { user: true } } } })
    expect(notifications.map((item) => item.membership?.user.email).sort()).toEqual(['arta@student.test', 'parent@family.test'])
    expect(notifications[0]?.title).toContain('New invoice: Mathematics · Group A · Course fee')
    expect(notifications.find((item) => item.membership?.user.email === 'parent@family.test')?.link).toBe(`/dashboard/my-children/${artaId}`)
  })
})

describe('changing a course’s payment terms', () => {
  it('leaves issued invoices exactly as they were, and prices new enrolments on the new terms', async () => {
    await setPayment(ONE_TIME)
    await enrol(artaId)
    const [before] = await invoicesOf(artaId)

    await setPayment({ ...ONE_TIME, amount_minor: 20_000, currency: 'GBP' })
    await issueDueInvoices()
    await enrol(besaId)

    const [after] = await invoicesOf(artaId)
    expect(after).toMatchObject({ id: before?.id, amount_minor: 12_000, currency: 'EUR', terms: before?.terms })
    expect(await invoicesOf(besaId)).toEqual([expect.objectContaining({ amount_minor: 20_000, currency: 'GBP', terms: expect.objectContaining({ plan_version: 2 }) })])
  })

  it('applies changed terms to the periods not yet issued, without touching the ones that were', async () => {
    await setPayment({ payment_type: 'MONTHLY', amount_minor: 4_500, currency: 'EUR' })
    await enrol(artaId)

    await setPayment({ payment_type: 'MONTHLY', amount_minor: 5_000, currency: 'EUR' })
    setDay('2026-12-01')
    await issueDueInvoices()

    expect((await invoicesOf(artaId)).map((invoice) => [invoice.period_key, invoice.amount_minor])).toEqual([
      ['m:2026-11', 4_500],
      ['m:2026-12', 5_000],
    ])
  })

  it('stops invoicing when the course becomes free, and keeps what was issued', async () => {
    await setPayment({ payment_type: 'MONTHLY', amount_minor: 4_500, currency: 'EUR' })
    await enrol(artaId)

    await setPayment({ payment_type: 'FREE' })
    setDay('2026-12-01')
    await issueDueInvoices()

    expect((await invoicesOf(artaId)).map((invoice) => invoice.period_key)).toEqual(['m:2026-11'])
  })
})

describe('showing the terms to staff while they enrol', () => {
  it('gives the group the current payment terms of its course, and the newest after a change', async () => {
    const readGroup = async () => (await request(app).get(path(`groups/${groupId}`)).set('Authorization', ownerAuth)).body.data

    expect((await readGroup()).payment).toEqual({ payment_type: 'FREE' })

    await setPayment(CUSTOM)
    expect((await readGroup()).payment).toMatchObject({ payment_type: 'CUSTOM', currency: 'EUR' })

    await setPayment(ONE_TIME)
    expect((await readGroup()).payment).toEqual(ONE_TIME)
  })
})

describe('when a student leaves', () => {
  const withdraw = async (studentId: string) => {
    const enrolment = await prisma.groupEnrolment.findFirstOrThrow({ where: { student_id: studentId, group_id: groupId, withdrawn_on: null } })
    // The clock jumps in these tests, so the token from the start of the test may have expired
    return request(app).post(path(`groups/${groupId}/enrolments/${enrolment.id}/withdraw`)).set('Authorization', await loginAs('owner@oxford.test'))
  }

  it('stops issuing future invoices but keeps every invoice already issued', async () => {
    await setPayment({ payment_type: 'MONTHLY', amount_minor: 4_500, currency: 'EUR' })
    await enrol(artaId)
    setDay('2026-12-01')
    await issueDueInvoices()

    setDay('2026-12-15')
    expect((await withdraw(artaId)).status).toBe(200)
    setDay('2027-03-01')
    await issueDueInvoices()

    expect((await invoicesOf(artaId)).map((invoice) => [invoice.period_key, invoice.status])).toEqual([
      ['m:2026-11', 'OPEN'],
      ['m:2026-12', 'OPEN'],
    ])
  })

  it('does not issue the later installments of a custom plan', async () => {
    await setPayment(CUSTOM)
    await enrol(artaId)
    await withdraw(artaId)
    setDay('2027-06-01')
    await issueDueInvoices()

    expect((await invoicesOf(artaId)).map((invoice) => invoice.installment_position)).toEqual([1])
  })

  it('does not invoice twice when the student is moved to another group of the same course', async () => {
    await setPayment(ONE_TIME)
    await enrol(artaId)
    const year = await prisma.academicYear.findFirstOrThrow({ where: { organization_id: organizationId } })
    const other = await prisma.group.create({ data: { organization_id: organizationId, course_id: courseId, name: 'Group B', academic_year_id: year.id } })
    const enrolment = await prisma.groupEnrolment.findFirstOrThrow({ where: { student_id: artaId, withdrawn_on: null } })

    await request(app).post(path(`groups/${groupId}/enrolments/${enrolment.id}/move`)).set('Authorization', ownerAuth).send({ group_id: other.id })
    setDay('2026-11-11')
    await issueDueInvoices()

    expect(await invoicesOf(artaId)).toHaveLength(1)
  })
})
