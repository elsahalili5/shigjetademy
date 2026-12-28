import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createFakePaymentProvider, signedWebhook } from '../../../test/fake-payment-provider.ts'
import { createCourse } from '../../../test/factories.ts'
import { createPaymentWorld } from '../../../test/payment-world.ts'
import type { PaymentWorld } from '../../../test/payment-world.ts'
import { issueDueInvoices, issueInvoicesForEnrolment } from './invoice-issuing.ts'
import { setPaymentProvider } from './provider-registry.ts'

let world: PaymentWorld
let fake: ReturnType<typeof createFakePaymentProvider>
let englishGroupId: string

const org = (route: string) => `/api/organizations/${world.organization.id}/${route}`

const send = async ({ method = 'post', email, url, body = {} }: { method?: 'post' | 'get'; email: string; url: string; body?: object }) =>
  method === 'get' ? request(app).get(url).set('Authorization', await world.login(email)) : request(app).post(url).set('Authorization', await world.login(email)).send(body)

/** Arta pays her invoice in full: checkout, then the provider's signed confirmation */
const payInvoice = async (invoiceId: string) => {
  await send({ email: 'arta@student.test', url: org(`me/invoices/${invoiceId}/checkout`) })
  const payment = await prisma.payment.findFirstOrThrow({ where: { invoice_id: invoiceId }, orderBy: { created_at: 'desc' } })
  const { body, signature } = signedWebhook({ id: `evt_${payment.id}`, type: 'succeeded', paymentId: payment.id, amountMinor: payment.amount_minor, currency: payment.currency })
  await request(app).post('/api/webhooks/stripe').set('Content-Type', 'application/json').set('stripe-signature', signature).send(body)
  return prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })
}

const artaEnrolmentPath = async () => {
  const enrolment = await prisma.groupEnrolment.findFirstOrThrow({ where: { student_id: world.arta.id, group_id: world.group.id } })
  return org(`groups/${world.group.id}/enrolments/${enrolment.id}`)
}

const moveArta = async (body: object) => send({ email: 'owner@oxford.test', url: `${await artaEnrolmentPath()}/move`, body: { group_id: englishGroupId, ...body } })

/** The daily run on the day after the move, when the new seat starts and its invoice is issued */
const runNextDay = async () => {
  vi.setSystemTime(new Date('2026-11-11T10:00:00.000Z'))
  await issueDueInvoices()
}

const englishInvoice = () => prisma.invoice.findFirstOrThrow({ where: { student_id: world.arta.id, group_id: englishGroupId } })

const myCredit = async () => (await send({ method: 'get', email: 'arta@student.test', url: org('me/credit') })).body.data

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-10T10:00:00.000Z'))
  world = await createPaymentWorld()
  fake = createFakePaymentProvider()
  setPaymentProvider(fake.provider)
  // English costs €30, once
  const english = await createCourse({ organizationId: world.organization.id, name: 'English' })
  await prisma.coursePaymentPlan.create({ data: { course_id: english.id, version: 1, payment_type: 'ONE_TIME', amount_minor: 3_000, currency: 'EUR' } })
  const group = await prisma.group.create({ data: { organization_id: world.organization.id, course_id: english.id, name: 'Group E', academic_year_id: world.group.academic_year_id } })
  englishGroupId = group.id
})

afterEach(() => {
  setPaymentProvider(undefined)
  vi.useRealTimers()
})

describe('moving a student to another course with credit', () => {
  it('turns the unused part of what they paid into credit, pays the new course with it and keeps the rest', async () => {
    await payInvoice(world.artaInvoice.id)
    // A one-time fee pays for the course, from joining on 10 Nov to the school year's end on 30 Jun: 233 days, 232 of them after today
    expect((await send({ method: 'get', email: 'owner@oxford.test', url: `${await artaEnrolmentPath()}/credit` })).body.data).toEqual({
      amount_minor: 9_957,
      currency: 'EUR',
      lines: [{ invoice_id: world.artaInvoice.id, description: expect.any(String), amount_minor: 10_000, period_start: '2026-11-10', period_end: '2027-06-30', total_days: 233, unused_days: 232, credit_minor: 9_957 }],
    })

    expect((await moveArta({ credit_minor: 9_957 })).status).toBe(201)
    expect(await myCredit()).toEqual([{ amount_minor: 9_957, currency: 'EUR' }])
    await runNextDay()

    expect(await englishInvoice()).toMatchObject({ amount_minor: 3_000, credit_minor: 3_000, status: 'PAID' })
    expect(await myCredit()).toEqual([{ amount_minor: 6_957, currency: 'EUR' }])
    // Paid already, so the family isn't told to pay it
    expect(await prisma.notification.count({ where: { type: 'INVOICE_ISSUED', source_id: (await englishInvoice()).id } })).toBe(0)
    // No money moved, so no fee is taken twice
    expect(await prisma.ledgerEntry.count({ where: { invoice_id: (await englishInvoice()).id } })).toBe(0)
  })

  it('pays part of an invoice and charges only the rest online', async () => {
    await payInvoice(world.artaInvoice.id)
    await moveArta({ credit_minor: 2_000 })
    await runNextDay()

    const invoice = await englishInvoice()
    expect(invoice).toMatchObject({ credit_minor: 2_000, status: 'OPEN' })
    const mine = (await send({ method: 'get', email: 'arta@student.test', url: org('me/invoices') })).body.data
    expect(mine.find((item: { id: string }) => item.id === invoice.id)).toMatchObject({ amount_minor: 3_000, credit_minor: 2_000 })

    const payment = await payInvoice(invoice.id)
    expect(payment).toMatchObject({ amount_minor: 1_000, status: 'SUCCEEDED' })
    expect(await englishInvoice()).toMatchObject({ status: 'PAID' })
    expect(await myCredit()).toEqual([])
  })

  it('gives the credit back when the invoice it paid is voided', async () => {
    await payInvoice(world.artaInvoice.id)
    await moveArta({ credit_minor: 2_000 })
    await runNextDay()

    expect((await send({ email: 'accountant@oxford.test', url: org(`invoices/${(await englishInvoice()).id}/void`) })).status).toBe(200)

    expect(await myCredit()).toEqual([{ amount_minor: 2_000, currency: 'EUR' }])
  })

  it('refuses more than was paid, credit inside the same course, and nothing paid', async () => {
    expect((await send({ method: 'get', email: 'owner@oxford.test', url: `${await artaEnrolmentPath()}/credit` })).body.data).toBeNull()
    expect((await moveArta({ credit_minor: 1_000 })).status).toBe(400)

    await payInvoice(world.artaInvoice.id)
    expect((await moveArta({ credit_minor: 9_958 })).status).toBe(400)
    const sameCourse = await prisma.group.create({ data: { organization_id: world.organization.id, course_id: world.course.id, name: 'Group B', academic_year_id: world.group.academic_year_id } })
    const refused = await send({ email: 'owner@oxford.test', url: `${await artaEnrolmentPath()}/move`, body: { group_id: sameCourse.id, credit_minor: 5_000 } })
    expect(refused.status).toBe(409)
    // A refused move leaves the student where they were
    expect(await prisma.groupEnrolment.count({ where: { student_id: world.arta.id, withdrawn_on: null } })).toBe(1)
    expect(await myCredit()).toEqual([])
  })
})

describe('refunding a student’s credit', () => {
  it('pays the credit back through the payment it came from, and refunds the invoice only for what isn’t credit', async () => {
    const payment = await payInvoice(world.artaInvoice.id)
    await moveArta({ credit_minor: 6_000 })
    await runNextDay()

    // €60 became credit and €30 of it paid English: the old invoice itself can still give back only the €40 that never became credit
    expect((await send({ email: 'accountant@oxford.test', url: org(`invoices/${world.artaInvoice.id}/refund`), body: { amount_minor: 4_001 } })).status).toBe(400)
    const staffInvoices = (await send({ method: 'get', email: 'accountant@oxford.test', url: org(`invoices?student_id=${world.arta.id}`) })).body.data
    expect(staffInvoices.find((item: { id: string }) => item.id === world.artaInvoice.id)).toMatchObject({ refundable_minor: 4_000 })

    const listed = (await send({ method: 'get', email: 'accountant@oxford.test', url: org('payments/credits') })).body.data
    expect(listed).toEqual([{ student: expect.objectContaining({ id: world.arta.id, first_name: 'Arta' }), amount_minor: 3_000, currency: 'EUR' }])

    const refunded = await send({ email: 'accountant@oxford.test', url: org(`students/${world.arta.id}/credit/refund`) })
    expect(refunded.status).toBe(201)
    expect(refunded.body.data).toEqual({ refunded_minor: 3_000, failed_minor: 0 })
    expect(fake.refunds).toEqual([expect.objectContaining({ amountMinor: 3_000, providerPaymentId: payment.provider_payment_id })])
    expect(await myCredit()).toEqual([])
    const entry = await prisma.ledgerEntry.findFirstOrThrow({ where: { payment_id: payment.id, kind: 'REFUND' } })
    expect(entry).toMatchObject({ gross_minor: -3_000, fee_minor: -90 })

    expect((await send({ email: 'accountant@oxford.test', url: org(`invoices/${world.artaInvoice.id}/refund`) })).body.data).toMatchObject({ amount_minor: 4_000 })
    expect((await send({ email: 'accountant@oxford.test', url: org(`students/${world.arta.id}/credit/refund`) })).status).toBe(409)
  })

  it('keeps the credit when the provider refuses the refund', async () => {
    await payInvoice(world.artaInvoice.id)
    await moveArta({ credit_minor: 5_000 })
    fake.failNextRefunds(true)

    expect((await send({ email: 'accountant@oxford.test', url: org(`students/${world.arta.id}/credit/refund`) })).status).toBe(502)

    expect(await myCredit()).toEqual([{ amount_minor: 5_000, currency: 'EUR' }])
  })

  it('shows a parent their child’s credit, and keeps the list and refunds to payments staff', async () => {
    await payInvoice(world.artaInvoice.id)
    await moveArta({ credit_minor: 5_000 })

    expect((await send({ method: 'get', email: 'parent@family.test', url: org(`me/children/${world.arta.id}/credit`) })).body.data).toEqual([{ amount_minor: 5_000, currency: 'EUR' }])
    expect((await send({ method: 'get', email: 'arta@student.test', url: org('payments/credits') })).status).toBe(403)
    expect((await send({ email: 'registrar@oxford.test', url: org(`students/${world.arta.id}/credit/refund`) })).status).toBe(403)
  })
})

describe('credit from a monthly course', () => {
  /** Arta on a €100-a-month course since 1 Nov, with November and December invoiced and paid, seen on the given day */
  const monthlyArta = async (today: string) => {
    vi.setSystemTime(new Date(`${today}T10:00:00.000Z`))
    const course = await createCourse({ organizationId: world.organization.id, name: 'Databases and SQL' })
    await prisma.coursePaymentPlan.create({ data: { course_id: course.id, version: 1, payment_type: 'MONTHLY', amount_minor: 10_000, currency: 'EUR' } })
    const group = await prisma.group.create({ data: { organization_id: world.organization.id, course_id: course.id, name: 'Group D', academic_year_id: world.group.academic_year_id } })
    const enrolment = await prisma.groupEnrolment.create({ data: { group_id: group.id, student_id: world.arta.id, enrolled_on: new Date('2026-11-01') } })
    await prisma.$transaction((tx) => issueInvoicesForEnrolment({ tx, enrolmentId: enrolment.id, today }))
    const invoices = await prisma.invoice.findMany({ where: { enrolment_id: enrolment.id }, orderBy: { period_start: 'asc' } })
    for (const invoice of invoices) await payInvoice(invoice.id)
    return { path: org(`groups/${group.id}/enrolments/${enrolment.id}`), invoices }
  }

  it('offers only the unused days of the month still running, never a month already over', async () => {
    const { path, invoices } = await monthlyArta('2026-12-28')
    expect(invoices.map((invoice) => invoice.period_key)).toEqual(['m:2026-11', 'm:2026-12'])

    const credit = (await send({ method: 'get', email: 'owner@oxford.test', url: `${path}/credit` })).body.data

    // €200 paid in all, but November is over and December has 3 of its 31 days left: €9.67
    expect(credit).toMatchObject({ amount_minor: 967, lines: [expect.objectContaining({ invoice_id: invoices[1].id, total_days: 31, unused_days: 3, credit_minor: 967 })] })
    const tooMuch = await send({ email: 'owner@oxford.test', url: `${path}/move`, body: { group_id: englishGroupId, credit_minor: 10_000 } })
    expect(tooMuch.status).toBe(400)
    expect(tooMuch.body.error).toBe('That is more than the unused part of what the student paid for this course.')

    expect((await send({ email: 'owner@oxford.test', url: `${path}/move`, body: { group_id: englishGroupId, credit_minor: 967 } })).status).toBe(201)
    // Her Mathematics fee is still open, so the €9.67 pays part of it straight away
    expect(await prisma.invoice.findUniqueOrThrow({ where: { id: world.artaInvoice.id } })).toMatchObject({ credit_minor: 967, status: 'OPEN' })
    expect(await myCredit()).toEqual([])
    expect(await prisma.invoice.findMany({ where: { id: { in: invoices.map((invoice) => invoice.id) } }, select: { credited_out_minor: true }, orderBy: { period_start: 'asc' } })).toEqual([{ credited_out_minor: 0 }, { credited_out_minor: 967 }])
  })

  it('offers nothing once the month is fully used', async () => {
    const { path } = await monthlyArta('2026-12-31')

    expect((await send({ method: 'get', email: 'owner@oxford.test', url: `${path}/credit` })).body.data).toMatchObject({ amount_minor: 0 })
    expect((await send({ email: 'owner@oxford.test', url: `${path}/move`, body: { group_id: englishGroupId, credit_minor: 1 } })).status).toBe(400)
    expect(await myCredit()).toEqual([])
  })
})

/** Arta in Physics too, a €40 one-time course of her own starting on the given day */
const addPhysics = async (startsOn: string) => {
  const physics = await createCourse({ organizationId: world.organization.id, name: 'Physics' })
  await prisma.coursePaymentPlan.create({ data: { course_id: physics.id, version: 1, payment_type: 'ONE_TIME', amount_minor: 4_000, currency: 'EUR' } })
  const group = await prisma.group.create({ data: { organization_id: world.organization.id, course_id: physics.id, name: 'Group P', academic_year_id: world.group.academic_year_id } })
  const enrolment = await prisma.groupEnrolment.create({ data: { group_id: group.id, student_id: world.arta.id, enrolled_on: new Date(startsOn) } })
  return { physics, group, enrolment }
}

describe('credit pays any of the student’s courses at the school', () => {
  it('pays the new course and another course of theirs from one balance, in a fixed order, the rest online', async () => {
    await payInvoice(world.artaInvoice.id)
    // English (€30) and Physics (€40) both start tomorrow; €50 of credit covers English in full and €20 of Physics
    const { group: physicsGroup } = await addPhysics('2026-11-11')
    await moveArta({ credit_minor: 5_000 })
    await runNextDay()

    const physicsInvoice = await prisma.invoice.findFirstOrThrow({ where: { student_id: world.arta.id, group_id: physicsGroup.id }, include: { enrolment: true } })
    const english = await prisma.invoice.findFirstOrThrow({ where: { student_id: world.arta.id, group_id: englishGroupId }, include: { enrolment: true } })
    // The daily run takes a student's seats oldest first, then by seat, so the order is the same every time
    const [first, second] = [english, physicsInvoice].toSorted((a, b) => a.enrolment.enrolled_on.getTime() - b.enrolment.enrolled_on.getTime() || a.enrolment.id.localeCompare(b.enrolment.id))
    expect(first.credit_minor + second.credit_minor).toBe(5_000)
    expect(first).toMatchObject({ credit_minor: first.amount_minor, status: 'PAID' })
    expect(second).toMatchObject({ credit_minor: 5_000 - first.amount_minor, status: 'OPEN' })
    expect(await myCredit()).toEqual([])

    // The part left on the open one is paid online, and only that part is charged
    const payment = await payInvoice(second.id)
    expect(payment.amount_minor).toBe(second.amount_minor - second.credit_minor)
  })

  it('pays a later invoice of another course with credit left over', async () => {
    await payInvoice(world.artaInvoice.id)
    await moveArta({ credit_minor: 6_000 })
    await runNextDay()
    expect(await myCredit()).toEqual([{ amount_minor: 3_000, currency: 'EUR' }])

    const { enrolment } = await addPhysics('2026-11-11')
    await prisma.$transaction((tx) => issueInvoicesForEnrolment({ tx, enrolmentId: enrolment.id, today: '2026-11-11' }))

    expect(await prisma.invoice.findFirstOrThrow({ where: { enrolment_id: enrolment.id } })).toMatchObject({ amount_minor: 4_000, credit_minor: 3_000, status: 'OPEN' })
    expect(await myCredit()).toEqual([])
  })

  it('returns a voided invoice’s credit to the balance, where another course can use it', async () => {
    await payInvoice(world.artaInvoice.id)
    await moveArta({ credit_minor: 2_000 })
    await runNextDay()
    await send({ email: 'accountant@oxford.test', url: org(`invoices/${(await englishInvoice()).id}/void`) })
    expect(await myCredit()).toEqual([{ amount_minor: 2_000, currency: 'EUR' }])

    const { enrolment } = await addPhysics('2026-11-11')
    await prisma.$transaction((tx) => issueInvoicesForEnrolment({ tx, enrolmentId: enrolment.id, today: '2026-11-11' }))

    expect(await prisma.invoice.findFirstOrThrow({ where: { enrolment_id: enrolment.id } })).toMatchObject({ credit_minor: 2_000, status: 'OPEN' })
    expect(await myCredit()).toEqual([])
  })

  it('never lets one student’s credit pay another student’s invoice', async () => {
    await payInvoice(world.artaInvoice.id)
    await moveArta({ credit_minor: 5_000 })
    const besaEnrolment = await prisma.groupEnrolment.create({ data: { group_id: englishGroupId, student_id: world.besa.id, enrolled_on: new Date('2026-11-11') } })
    await runNextDay()

    expect(await prisma.invoice.findFirstOrThrow({ where: { enrolment_id: besaEnrolment.id } })).toMatchObject({ credit_minor: 0, status: 'OPEN' })
    expect(await prisma.studentCreditEntry.count({ where: { student_id: world.besa.id } })).toBe(0)
  })

  it('refunds the whole balance and gives back only the matching part of the 3% fee', async () => {
    const payment = await payInvoice(world.artaInvoice.id)
    await moveArta({ credit_minor: 5_000 })
    const feeBefore = (await prisma.ledgerEntry.aggregate({ where: { payment_id: payment.id }, _sum: { fee_minor: true } }))._sum.fee_minor

    expect((await send({ email: 'accountant@oxford.test', url: org(`students/${world.arta.id}/credit/refund`) })).body.data).toEqual({ refunded_minor: 5_000, failed_minor: 0 })

    // €100 paid with €3 fee; €50 back gives back €1.50 of it, and Shigjetademy keeps the rest
    expect(feeBefore).toBe(300)
    expect((await prisma.ledgerEntry.aggregate({ where: { payment_id: payment.id }, _sum: { fee_minor: true } }))._sum.fee_minor).toBe(150)
    expect(await myCredit()).toEqual([])
    expect((await send({ email: 'accountant@oxford.test', url: org(`students/${world.arta.id}/credit/refund`) })).status).toBe(409)
  })
})

describe('new credit pays the invoices the student already has open', () => {
  /** An open invoice for Arta in another course, issued on the day she joined it */
  const openInvoiceFor = async ({ name, amountMinor, joinedOn }: { name: string; amountMinor: number; joinedOn: string }) => {
    const course = await createCourse({ organizationId: world.organization.id, name })
    await prisma.coursePaymentPlan.create({ data: { course_id: course.id, version: 1, payment_type: 'ONE_TIME', amount_minor: amountMinor, currency: 'EUR' } })
    const group = await prisma.group.create({ data: { organization_id: world.organization.id, course_id: course.id, name: `Group ${name}`, academic_year_id: world.group.academic_year_id } })
    const enrolment = await prisma.groupEnrolment.create({ data: { group_id: group.id, student_id: world.arta.id, enrolled_on: new Date(joinedOn) } })
    await prisma.$transaction((tx) => issueInvoicesForEnrolment({ tx, enrolmentId: enrolment.id, today: joinedOn }))
    return prisma.invoice.findFirstOrThrow({ where: { enrolment_id: enrolment.id } })
  }

  it('pays an open invoice of another course at once, and keeps what is left for later', async () => {
    await payInvoice(world.artaInvoice.id)
    const physics = await openInvoiceFor({ name: 'Physics', amountMinor: 4_000, joinedOn: '2026-11-03' })

    const moved = await moveArta({ credit_minor: 5_000 })

    expect(moved.status).toBe(201)
    expect(moved.body.data.credit).toEqual({ created_minor: 5_000, applied_minor: 4_000, paid_invoices: 1, part_paid_invoices: 0, left_minor: 1_000, currency: 'EUR' })
    expect(await prisma.invoice.findUniqueOrThrow({ where: { id: physics.id } })).toMatchObject({ credit_minor: 4_000, status: 'PAID' })
    expect(await myCredit()).toEqual([{ amount_minor: 1_000, currency: 'EUR' }])
    // No money moved for it, so no fee is taken again
    expect(await prisma.ledgerEntry.count({ where: { invoice_id: physics.id } })).toBe(0)

    // The €10 left pays the new course's first invoice tomorrow
    await runNextDay()
    expect(await englishInvoice()).toMatchObject({ credit_minor: 1_000, status: 'OPEN' })
  })

  it('pays the oldest due first, part of the next, and charges only the rest online', async () => {
    await payInvoice(world.artaInvoice.id)
    const older = await openInvoiceFor({ name: 'Physics', amountMinor: 4_000, joinedOn: '2026-11-01' })
    const newer = await openInvoiceFor({ name: 'Chemistry', amountMinor: 4_000, joinedOn: '2026-11-05' })

    const moved = await moveArta({ credit_minor: 6_000 })

    expect(moved.body.data.credit).toMatchObject({ applied_minor: 6_000, paid_invoices: 1, part_paid_invoices: 1, left_minor: 0 })
    expect(await prisma.invoice.findUniqueOrThrow({ where: { id: older.id } })).toMatchObject({ credit_minor: 4_000, status: 'PAID' })
    expect(await prisma.invoice.findUniqueOrThrow({ where: { id: newer.id } })).toMatchObject({ credit_minor: 2_000, status: 'OPEN' })
    expect((await payInvoice(newer.id)).amount_minor).toBe(2_000)
    expect(await prisma.invoice.findUniqueOrThrow({ where: { id: newer.id } })).toMatchObject({ status: 'PAID' })
  })

  it('leaves alone an invoice with a checkout still running, and another student’s invoices', async () => {
    await payInvoice(world.artaInvoice.id)
    const physics = await openInvoiceFor({ name: 'Physics', amountMinor: 4_000, joinedOn: '2026-11-03' })
    await send({ email: 'arta@student.test', url: org(`me/invoices/${physics.id}/checkout`) })
    const besaBefore = await prisma.invoice.findUniqueOrThrow({ where: { id: world.besaInvoice.id } })

    const moved = await moveArta({ credit_minor: 5_000 })

    expect(moved.body.data.credit).toMatchObject({ applied_minor: 0, paid_invoices: 0, left_minor: 5_000 })
    expect(await prisma.invoice.findUniqueOrThrow({ where: { id: physics.id } })).toMatchObject({ credit_minor: 0, status: 'OPEN' })
    expect(await prisma.invoice.findUniqueOrThrow({ where: { id: world.besaInvoice.id } })).toEqual(besaBefore)
    // The payer finishes the checkout they started, for the full amount, and it is recorded
    const payment = await prisma.payment.findFirstOrThrow({ where: { invoice_id: physics.id, status: 'PENDING' } })
    const { body, signature } = signedWebhook({ id: `evt_${payment.id}`, type: 'succeeded', paymentId: payment.id, amountMinor: 4_000, currency: 'EUR' })
    await request(app).post('/api/webhooks/stripe').set('Content-Type', 'application/json').set('stripe-signature', signature).send(body)
    expect(await prisma.invoice.findUniqueOrThrow({ where: { id: physics.id } })).toMatchObject({ status: 'PAID', credit_minor: 0 })
    expect(await myCredit()).toEqual([{ amount_minor: 5_000, currency: 'EUR' }])
  })
})

