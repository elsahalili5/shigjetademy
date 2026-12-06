import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createOrganization, createUser, loginAs } from '../../../test/factories.ts'

let organizationId: string
let coursesPath: string
let ownerAuth: string
let departmentId: string

const body = (payment?: unknown, overrides: Record<string, unknown> = {}) => ({
  name: 'Mathematics',
  code: '',
  description: '',
  level: 'B2',
  department_id: departmentId,
  ...(payment ? { payment } : {}),
  ...overrides,
})

const addCourse = async (payment?: unknown) => request(app).post(coursesPath).set('Authorization', ownerAuth).send(body(payment))

const editCourse = async ({ courseId, payment, overrides }: { courseId: string; payment?: unknown; overrides?: Record<string, unknown> }) =>
  request(app).put(`${coursesPath}/${courseId}`).set('Authorization', ownerAuth).send(body(payment, overrides))

const ONE_TIME = { payment_type: 'ONE_TIME', amount_minor: 12_000, currency: 'EUR' }

const CUSTOM = {
  payment_type: 'CUSTOM',
  currency: 'ALL',
  installments: [
    { amount_minor: 5_000, due_after_days: 30 },
    { amount_minor: 5_000, due_after_days: 0 },
  ],
}

beforeEach(async () => {
  const owner = await createUser({ email: 'owner@oxford.test' })
  const organization = await createOrganization({ name: 'Oxford Academy', ownerId: owner.id, type: 'ACADEMY' })
  organizationId = organization.id
  coursesPath = `/api/organizations/${organizationId}/courses`
  ownerAuth = await loginAs('owner@oxford.test')
  departmentId = (await prisma.department.create({ data: { organization_id: organizationId, name: 'Sciences' } })).id
})

describe('a course’s payment settings', () => {
  it('leaves a course free when none are given, with no plan stored', async () => {
    const response = await addCourse()

    expect(response.status).toBe(201)
    expect(response.body.data.payment).toEqual({ payment_type: 'FREE' })
    expect(await prisma.coursePaymentPlan.count()).toBe(0)
  })

  it.each([
    ['one-time', ONE_TIME],
    ['monthly', { payment_type: 'MONTHLY', amount_minor: 4_500, currency: 'USD' }],
    ['yearly', { payment_type: 'YEARLY', amount_minor: 90_000, currency: 'GBP' }],
  ])('saves and reads back a %s price and currency', async (_name, payment) => {
    const response = await addCourse(payment)

    expect(response.status).toBe(201)
    expect(response.body.data.payment).toEqual(payment)
    expect((await request(app).get(coursesPath).set('Authorization', ownerAuth)).body.data.courses[0].payment).toEqual(payment)
  })

  it('saves a custom plan with its installments in the order they fall due', async () => {
    const response = await addCourse(CUSTOM)

    expect(response.status).toBe(201)
    expect(response.body.data.payment).toEqual({ ...CUSTOM, installments: [CUSTOM.installments[1], CUSTOM.installments[0]] })
  })

  it('prices each course on its own, in its own currency', async () => {
    await addCourse(ONE_TIME)
    const other = await request(app).post(coursesPath).set('Authorization', ownerAuth).send(body({ payment_type: 'MONTHLY', amount_minor: 3_000, currency: 'CHF' }, { name: 'Physics' }))

    const courses = (await request(app).get(coursesPath).set('Authorization', ownerAuth)).body.data.courses as { name: string; payment: { currency?: string } }[]
    expect(courses.find((item) => item.name === 'Mathematics')?.payment.currency).toBe('EUR')
    expect(courses.find((item) => item.name === 'Physics')?.payment.currency).toBe('CHF')
    expect(other.status).toBe(201)
  })

  it('writes a new version when the terms change, and none when they stay the same', async () => {
    const created = await addCourse(ONE_TIME)
    const courseId = created.body.data.id as string

    await editCourse({ courseId, payment: ONE_TIME })
    expect(await prisma.coursePaymentPlan.count()).toBe(1)

    const changed = await editCourse({ courseId, payment: { ...ONE_TIME, amount_minor: 15_000 } })
    expect(changed.body.data.payment.amount_minor).toBe(15_000)
    const versions = await prisma.coursePaymentPlan.findMany({ where: { course_id: courseId }, orderBy: { version: 'asc' } })
    expect(versions.map((plan) => [plan.version, plan.amount_minor])).toEqual([
      [1, 12_000],
      [2, 15_000],
    ])
  })

  it('keeps the earlier version’s terms on record when the course changes type or becomes free', async () => {
    const courseId = (await addCourse(CUSTOM)).body.data.id as string

    await editCourse({ courseId, payment: ONE_TIME })
    const free = await editCourse({ courseId, payment: { payment_type: 'FREE' } })

    expect(free.body.data.payment).toEqual({ payment_type: 'FREE' })
    const versions = await prisma.coursePaymentPlan.findMany({ where: { course_id: courseId }, orderBy: { version: 'asc' }, include: { installments: true } })
    expect(versions.map((plan) => plan.payment_type)).toEqual(['CUSTOM', 'ONE_TIME', 'FREE'])
    expect(versions[0]?.installments).toHaveLength(2)
  })

  it('invoices the students already enrolled as soon as a price is saved, once', async () => {
    const courseId = (await addCourse()).body.data.id
    const year = await prisma.academicYear.create({ data: { organization_id: organizationId, name: '2026–27', start_date: new Date('2026-09-01'), end_date: new Date('2027-06-30'), is_current: true } })
    const group = await prisma.group.create({ data: { organization_id: organizationId, course_id: courseId, name: 'Group A', academic_year_id: year.id } })
    const student = await prisma.student.create({ data: { organization_id: organizationId, first_name: 'Elsa', last_name: 'Halili', student_number: 'STU-1' } })
    await prisma.groupEnrolment.create({ data: { group_id: group.id, student_id: student.id, enrolled_on: new Date('2026-09-05') } })

    await editCourse({ courseId, payment: ONE_TIME })
    await editCourse({ courseId, payment: ONE_TIME })

    expect(await prisma.invoice.findMany({ where: { student_id: student.id }, select: { amount_minor: true, status: true } })).toEqual([{ amount_minor: 12_000, status: 'OPEN' }])
  })

  it('leaves the terms as they are when an edit says nothing about payment', async () => {
    const courseId = (await addCourse(ONE_TIME)).body.data.id as string

    const edited = await editCourse({ courseId, overrides: { description: 'Algebra' } })

    expect(edited.status).toBe(200)
    expect(edited.body.data.payment).toEqual(ONE_TIME)
    expect(await prisma.coursePaymentPlan.count()).toBe(1)
  })

  it('does not save the course when its payment terms are refused', async () => {
    const response = await addCourse({ ...ONE_TIME, currency: 'JPY' })

    expect(response.status).toBe(400)
    expect(await prisma.course.count()).toBe(0)
  })

  it.each([
    ['no amount', { payment_type: 'ONE_TIME', currency: 'EUR' }],
    ['a zero amount', { payment_type: 'MONTHLY', amount_minor: 0, currency: 'EUR' }],
    ['a fractional amount', { payment_type: 'YEARLY', amount_minor: 10.5, currency: 'EUR' }],
    ['a currency we do not take', { payment_type: 'ONE_TIME', amount_minor: 100, currency: 'JPY' }],
    ['no installments', { payment_type: 'CUSTOM', currency: 'EUR', installments: [] }],
    ['two installments on one day', { payment_type: 'CUSTOM', currency: 'EUR', installments: [{ amount_minor: 100, due_after_days: 5 }, { amount_minor: 100, due_after_days: 5 }] }],
    ['a negative due day', { payment_type: 'CUSTOM', currency: 'EUR', installments: [{ amount_minor: 100, due_after_days: -1 }] }],
    ['an unknown type', { payment_type: 'WEEKLY', amount_minor: 100, currency: 'EUR' }],
  ])('refuses %s', async (_name, payment) => {
    expect((await addCourse(payment)).status).toBe(400)
  })

  it('refuses paid terms for an organization that only pays a subscription, and keeps its courses free', async () => {
    await prisma.organizationBilling.create({ data: { organization_id: organizationId, billing_model: 'SUBSCRIPTION' } })

    expect((await addCourse(ONE_TIME)).status).toBe(403)
    const free = await addCourse({ payment_type: 'FREE' })
    expect(free.status).toBe(201)
    expect(free.body.data.payment).toEqual({ payment_type: 'FREE' })
  })

  it('takes paid terms when the organization pays a commission, with or without a subscription', async () => {
    await prisma.organizationBilling.create({ data: { organization_id: organizationId, billing_model: 'COMMISSION_AND_SUBSCRIPTION' } })

    expect((await addCourse(ONE_TIME)).status).toBe(201)
  })
})
