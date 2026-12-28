import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../app.ts'
import { addDays, toDay } from '@lib/calendar-day.ts'
import { prisma } from '@lib/prisma.ts'
import { createFakePaymentProvider, signedWebhook } from '../../../test/fake-payment-provider.ts'
import type { FakeEvent } from '../../../test/fake-payment-provider.ts'
import { createUser } from '../../../test/factories.ts'
import { createPaymentWorld } from '../../../test/payment-world.ts'
import type { PaymentWorld } from '../../../test/payment-world.ts'
import { issueInvoicesForEnrolment } from './invoice-issuing.ts'
import { setPaymentProvider } from './provider-registry.ts'
import { getStudentAccess, getSuspensionDay } from './student-access-rules.ts'
import { syncAllStudentAccess } from './student-access.service.ts'

let world: PaymentWorld
let fake: ReturnType<typeof createFakePaymentProvider>

const org = (route: string) => `/api/organizations/${world.organization.id}/${route}`

type Method = 'get' | 'post'

const as = async ({ email, method = 'get', url }: { email: string; method?: Method; url: string }) => request(app)[method](url).set('Authorization', await world.login(email))

/** Midday on that calendar day, so the organization's day is the same whatever its time zone */
const setDay = (day: string) => vi.setSystemTime(new Date(`${day}T11:00:00.000Z`))

const sendWebhook = (event: FakeEvent) => {
  const { body, signature } = signedWebhook(event)
  return request(app).post('/api/webhooks/stripe').set('Content-Type', 'application/json').set('stripe-signature', signature).send(body)
}

const paidEvent = (payment: { id: string; amount_minor: number; currency: string }): FakeEvent => ({ id: `evt_paid_${payment.id}`, type: 'succeeded', paymentId: payment.id, amountMinor: payment.amount_minor, currency: payment.currency })

/** Starts a checkout as the student (or a parent for a child) and returns the pending payment it opened */
const startPayment = async ({ email, invoiceId, childId }: { email: string; invoiceId: string; childId?: string }) => {
  const route = childId ? `me/children/${childId}/invoices/${invoiceId}/checkout` : `me/invoices/${invoiceId}/checkout`
  const response = await as({ email, method: 'post', url: org(route) })
  expect(response.status, JSON.stringify(response.body)).toBe(200)
  return prisma.payment.findFirstOrThrow({ where: { invoice_id: invoiceId }, orderBy: { created_at: 'desc' } })
}

const payInvoice = async ({ email, invoiceId, childId }: { email: string; invoiceId: string; childId?: string }) => {
  const payment = await startPayment({ email, invoiceId, childId })
  const response = await sendWebhook(paidEvent(payment))
  expect(response.body.outcome).toBe('paid')
  return payment
}

/** A learning page a student reaches only with access */
const mySchool = (email = 'arta@student.test') => as({ email, url: org('me/student') })

const countActivity = (action: 'STUDENT_ACCESS_SUSPENDED' | 'STUDENT_ACCESS_RESTORED' | 'INVOICE_PAID' | 'PAYMENT_FAILED' | 'INVOICE_VOIDED') => prisma.activityLog.count({ where: { action, organization_id: world.organization.id } })

let artaDue: string

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  setDay('2026-11-10')
  world = await createPaymentWorld()
  fake = createFakePaymentProvider()
  setPaymentProvider(fake.provider)
  artaDue = toDay(world.artaInvoice.due_date)
})

afterEach(() => {
  setPaymentProvider(undefined)
  vi.useRealTimers()
})

describe('the grace period and suspension rule', () => {
  const invoice = { due_date: '2026-11-24', amount_minor: 10_000, currency: 'EUR' as const }

  it('keeps access until the 30th day after the due date and suspends from the 31st', () => {
    expect(getStudentAccess({ openInvoices: [invoice], today: '2026-11-24', suspendedAt: null, isPublic: false }).status).toBe('ACTIVE')
    expect(getStudentAccess({ openInvoices: [invoice], today: '2026-11-25', suspendedAt: null, isPublic: false }).status).toBe('GRACE')
    expect(getStudentAccess({ openInvoices: [invoice], today: '2026-12-24', suspendedAt: null, isPublic: false }).status).toBe('GRACE')
    expect(getStudentAccess({ openInvoices: [invoice], today: '2026-12-25', suspendedAt: null, isPublic: false })).toMatchObject({ status: 'SUSPENDED', overdue_since: '2026-11-24', suspends_on: '2026-12-25' })
  })

  it('counts from the oldest unpaid invoice and sums what is owed per currency', () => {
    const access = getStudentAccess({ openInvoices: [{ ...invoice, due_date: '2026-12-15' }, invoice, { ...invoice, due_date: '2027-01-15' }], today: '2027-01-05', suspendedAt: null, isPublic: false })

    expect(access).toMatchObject({ status: 'SUSPENDED', overdue_since: '2026-11-24', outstanding: [{ currency: 'EUR', amount_minor: 30_000 }], overdue: [{ currency: 'EUR', amount_minor: 20_000 }] })
  })
})

describe('a student who pays', () => {
  it('keeps access once the invoice is paid, also after the grace period would have ended', async () => {
    await payInvoice({ email: 'arta@student.test', invoiceId: world.artaInvoice.id })
    setDay(addDays({ day: artaDue, days: 60 }))

    expect((await mySchool()).status).toBe(200)
    expect((await as({ email: 'arta@student.test', url: org('me/access') })).body.data).toMatchObject({ status: 'ACTIVE', outstanding: [] })
  })
})

describe('the grace period', () => {
  it('lets a student in normally for the 30 days after the due date, and tells them when access stops', async () => {
    setDay(addDays({ day: artaDue, days: 30 }))

    const school = await mySchool()
    const access = await as({ email: 'arta@student.test', url: org('me/access') })

    expect(school.status).toBe(200)
    expect(access.body.data).toMatchObject({ status: 'GRACE', overdue_since: artaDue, suspends_on: getSuspensionDay(artaDue), outstanding: [{ currency: 'EUR', amount_minor: 10_000 }] })
    expect(await prisma.student.findUniqueOrThrow({ where: { id: world.arta.id } })).toMatchObject({ access_suspended_at: null })
  })
})

describe('suspension', () => {
  it('suspends a student automatically after 30 days, without anyone doing anything, and logs it once', async () => {
    setDay(addDays({ day: artaDue, days: 31 }))

    await syncAllStudentAccess()
    await syncAllStudentAccess()

    expect((await prisma.student.findUniqueOrThrow({ where: { id: world.arta.id } })).access_suspended_at).not.toBeNull()
    const entries = await prisma.activityLog.findMany({ where: { action: 'STUDENT_ACCESS_SUSPENDED', target_user_id: world.arta.user_id } })
    expect(entries).toEqual([expect.objectContaining({ actor_id: null, subject_name: 'Arta Gashi' })])
  })

  it('refuses a suspended student on every protected endpoint with 402, and keeps all their records', async () => {
    const before = await prisma.invoice.count()
    setDay(addDays({ day: artaDue, days: 31 }))

    for (const route of ['me/student', 'me/student/attendance', 'materials/spaces', 'assignments/mine', 'tests/mine', 'grades/mine', 'announcements', 'inbox/conversations', 'notifications']) {
      const response = await as({ email: 'arta@student.test', url: org(route) })
      expect(response.status, route).toBe(402)
      expect(response.body.code, route).toBe('PAYMENT_OVERDUE')
    }
    expect(await prisma.student.findUniqueOrThrow({ where: { id: world.arta.id } })).toMatchObject({ status: 'ACTIVE', user_id: world.arta.user_id })
    expect(await prisma.invoice.count()).toBe(before)
  })

  it('suspends only that student: another student who paid, the parent and the staff carry on', async () => {
    await payInvoice({ email: 'stranger@student.test', invoiceId: world.strangerInvoice.id })
    setDay(addDays({ day: artaDue, days: 31 }))

    expect((await mySchool()).status).toBe(402)
    expect((await mySchool('stranger@student.test')).status).toBe(200)
    expect((await as({ email: 'parent@family.test', url: org(`me/children/${world.arta.id}/invoices`) })).status).toBe(200)
    expect((await as({ email: 'owner@oxford.test', url: org('invoices') })).status).toBe(200)
    expect((await as({ email: 'registrar@oxford.test', url: org('students') })).status).toBe(200)
  })

  it('still lets a suspended student read what they owe and start paying it', async () => {
    setDay(addDays({ day: artaDue, days: 31 }))

    const invoices = await as({ email: 'arta@student.test', url: org('me/invoices') })
    const access = await as({ email: 'arta@student.test', url: org('me/access') })
    const checkout = await as({ email: 'arta@student.test', method: 'post', url: org(`me/invoices/${world.artaInvoice.id}/checkout`) })

    expect(invoices.status).toBe(200)
    expect(invoices.body.data).toEqual([expect.objectContaining({ id: world.artaInvoice.id, status: 'OPEN', is_overdue: true })])
    expect(access.body.data).toMatchObject({ status: 'SUSPENDED', outstanding: [{ currency: 'EUR', amount_minor: 10_000 }], suspended_at: expect.any(String) })
    expect(checkout.status).toBe(200)
    expect(checkout.body.data.url).toContain('checkout.fake.test')
  })
})

describe('restoring access', () => {
  it('restores access as soon as the payment is confirmed, with no one stepping in, and logs it', async () => {
    setDay(addDays({ day: artaDue, days: 40 }))
    await syncAllStudentAccess()

    await payInvoice({ email: 'arta@student.test', invoiceId: world.artaInvoice.id })

    expect((await prisma.student.findUniqueOrThrow({ where: { id: world.arta.id } })).access_suspended_at).toBeNull()
    expect((await mySchool()).status).toBe(200)
    expect(await countActivity('INVOICE_PAID')).toBe(1)
    expect(await countActivity('STUDENT_ACCESS_RESTORED')).toBe(1)
  })

  it('restores access when a parent pays for the child', async () => {
    setDay(addDays({ day: artaDue, days: 40 }))
    await syncAllStudentAccess()

    await payInvoice({ email: 'parent@family.test', invoiceId: world.artaInvoice.id, childId: world.arta.id })

    expect((await mySchool()).status).toBe(200)
    expect(await prisma.activityLog.findFirst({ where: { action: 'INVOICE_PAID' } })).toMatchObject({ actor_id: expect.any(String), subject_name: 'Arta Gashi · Mathematics · Group A · Course fee' })
  })

  it('keeps access suspended after a failed payment, and logs the failure', async () => {
    setDay(addDays({ day: artaDue, days: 40 }))
    const payment = await startPayment({ email: 'arta@student.test', invoiceId: world.artaInvoice.id })

    const response = await sendWebhook({ id: `evt_failed_${payment.id}`, type: 'failed', paymentId: payment.id, reason: 'Card declined' })

    expect(response.body.outcome).toBe('failed')
    expect((await mySchool()).status).toBe(402)
    expect(await prisma.invoice.findUniqueOrThrow({ where: { id: world.artaInvoice.id } })).toMatchObject({ status: 'OPEN' })
    expect(await countActivity('PAYMENT_FAILED')).toBe(1)
    expect(await countActivity('STUDENT_ACCESS_RESTORED')).toBe(0)
  })

  it('does not count a payment the browser says succeeded: only the signed webhook restores access', async () => {
    setDay(addDays({ day: artaDue, days: 40 }))
    await startPayment({ email: 'arta@student.test', invoiceId: world.artaInvoice.id })

    const forged = await request(app).post('/api/webhooks/stripe').set('Content-Type', 'application/json').set('stripe-signature', 'bad-signature').send(JSON.stringify({ id: 'evt_forged', type: 'succeeded' }))

    expect(forged.status).toBe(400)
    expect((await mySchool()).status).toBe(402)
  })

  it('handles a webhook delivered twice once: one payment, one ledger entry, one restoration', async () => {
    setDay(addDays({ day: artaDue, days: 40 }))
    await syncAllStudentAccess()
    const payment = await startPayment({ email: 'arta@student.test', invoiceId: world.artaInvoice.id })

    const first = await sendWebhook(paidEvent(payment))
    const second = await sendWebhook(paidEvent(payment))
    const again = await sendWebhook({ ...paidEvent(payment), id: `evt_retry_${payment.id}` })

    expect([first.body.outcome, second.body.outcome, again.body.outcome]).toEqual(['paid', 'duplicate', 'already_processed'])
    expect(await prisma.payment.count({ where: { invoice_id: world.artaInvoice.id, status: 'SUCCEEDED' } })).toBe(1)
    expect(await prisma.ledgerEntry.count({ where: { invoice_id: world.artaInvoice.id } })).toBe(1)
    expect(await countActivity('INVOICE_PAID')).toBe(1)
    expect(await countActivity('STUDENT_ACCESS_RESTORED')).toBe(1)
    // The sweep suspended the other two unpaid students as well; Arta was suspended once
    expect(await prisma.activityLog.count({ where: { action: 'STUDENT_ACCESS_SUSPENDED', target_user_id: world.arta.user_id } })).toBe(1)
  })

  it('restores access when staff void the overdue invoice, logging who did it', async () => {
    setDay(addDays({ day: artaDue, days: 40 }))
    await syncAllStudentAccess()
    const accountant = await prisma.user.findUniqueOrThrow({ where: { email: 'accountant@oxford.test' } })

    await as({ email: 'accountant@oxford.test', method: 'post', url: org(`invoices/${world.artaInvoice.id}/void`) })

    expect((await mySchool()).status).toBe(200)
    expect(await prisma.activityLog.findMany({ where: { action: { in: ['INVOICE_VOIDED', 'STUDENT_ACCESS_RESTORED'] } }, select: { action: true, actor_id: true } })).toEqual(
      expect.arrayContaining([
        { action: 'INVOICE_VOIDED', actor_id: accountant.id },
        { action: 'STUDENT_ACCESS_RESTORED', actor_id: accountant.id },
      ]),
    )
  })
})

describe('public schools', () => {
  const makePublic = () => prisma.organization.update({ where: { id: world.organization.id }, data: { sector: 'PUBLIC' } })

  const PROFILE = { name: 'Oxford Academy', type: 'School', country: 'XK', currency: 'EUR', email: '', phone: '', website: '' }

  it('never suspends anyone in a public organization, however long an invoice stays unpaid', () => {
    const invoice = { due_date: '2026-11-24', amount_minor: 10_000, currency: 'EUR' as const }

    expect(getStudentAccess({ openInvoices: [invoice], today: '2027-11-24', suspendedAt: null, isPublic: true })).toMatchObject({ status: 'OVERDUE', suspends_on: null, overdue_since: '2026-11-24' })
  })

  it('keeps every student, lecturer, admin, owner and parent working a year after an invoice was due, and records no suspension', async () => {
    await makePublic()
    setDay(addDays({ day: artaDue, days: 365 }))
    await syncAllStudentAccess()

    for (const route of ['me/student', 'me/student/attendance', 'materials/spaces', 'assignments/mine', 'tests/mine', 'grades/mine', 'announcements', 'notifications', 'me/invoices']) {
      expect((await as({ email: 'arta@student.test', url: org(route) })).status, route).toBe(200)
    }
    expect((await mySchool('stranger@student.test')).status).toBe(200)
    expect((await as({ email: 'owner@oxford.test', url: org('invoices') })).status).toBe(200)
    expect((await as({ email: 'accountant@oxford.test', url: org('payments/overdue-students') })).status).toBe(200)
    expect((await as({ email: 'registrar@oxford.test', url: org('students') })).status).toBe(200)
    expect((await as({ email: 'parent@family.test', url: org(`me/children/${world.arta.id}/invoices`) })).status).toBe(200)
    expect(await prisma.student.count({ where: { access_suspended_at: { not: null } } })).toBe(0)
    expect(await countActivity('STUDENT_ACCESS_SUSPENDED')).toBe(0)
  })

  it('still tells the student, the parent and staff what is owed, with no date access would pause', async () => {
    await makePublic()
    setDay(addDays({ day: artaDue, days: 90 }))

    const mine = await as({ email: 'arta@student.test', url: org('me/access') })
    const child = await as({ email: 'parent@family.test', url: org(`me/children/${world.arta.id}/access`) })
    const overdue = await as({ email: 'accountant@oxford.test', url: org('payments/overdue-students') })

    expect(mine.body.data).toMatchObject({ status: 'OVERDUE', suspends_on: null, outstanding: [{ currency: 'EUR', amount_minor: 10_000 }] })
    expect(child.body.data).toMatchObject({ status: 'OVERDUE', suspends_on: null })
    expect(overdue.body.data.map((row: { status: string; suspends_on: string | null }) => [row.status, row.suspends_on])).toEqual([
      ['OVERDUE', null],
      ['OVERDUE', null],
      ['OVERDUE', null],
    ])
  })

  it('lifts suspensions at once when the platform admin makes a school public, logging who did it', async () => {
    setDay(addDays({ day: artaDue, days: 40 }))
    await syncAllStudentAccess()
    expect((await mySchool()).status).toBe(402)
    const admin = await createUser({ email: 'admin@platform.test', isPlatformAdmin: true })

    const updated = await request(app).patch(`/api/organizations/${world.organization.id}/sector`).set('Authorization', await world.login('admin@platform.test')).send({ sector: 'PUBLIC' })

    expect(updated.status, JSON.stringify(updated.body)).toBe(200)
    expect(updated.body.data.sector).toBe('PUBLIC')
    expect(await prisma.student.count({ where: { access_suspended_at: { not: null } } })).toBe(0)
    expect(await prisma.activityLog.count({ where: { action: 'STUDENT_ACCESS_RESTORED', actor_id: admin.id } })).toBe(3)
    expect(await prisma.activityLog.findFirst({ where: { action: 'ORGANIZATION_SECTOR_CHANGED' }, select: { actor_id: true, subject_name: true } })).toEqual({ actor_id: admin.id, subject_name: 'Public' })
    expect((await mySchool()).status).toBe(200)
  })

  it('never lets the owner change public or private: the profile ignores it and the sector route refuses them', async () => {
    const ownerAuth = await world.login('owner@oxford.test')

    const saved = await request(app).put(org('profile')).set('Authorization', ownerAuth).send({ ...PROFILE, sector: 'PUBLIC' })
    expect(saved.status).toBe(200)
    expect((await prisma.organization.findUniqueOrThrow({ where: { id: world.organization.id } })).sector).toBe('PRIVATE')
    expect((await request(app).patch(`/api/organizations/${world.organization.id}/sector`).set('Authorization', ownerAuth).send({ sector: 'PUBLIC' })).status).toBe(403)

    await makePublic()
    await request(app).put(org('profile')).set('Authorization', ownerAuth).send({ ...PROFILE, sector: 'PRIVATE' })
    expect((await prisma.organization.findUniqueOrThrow({ where: { id: world.organization.id } })).sector).toBe('PUBLIC')
  })

  it('records the sector chosen when the organization is created', async () => {
    const response = await request(app).post('/api/organizations').set('Authorization', await world.login('owner@oxford.test')).send({ name: 'Shkolla Fillore', type: 'School', country: 'XK', currency: 'EUR', sector: 'PUBLIC' })

    expect(response.status, JSON.stringify(response.body)).toBe(201)
    expect((await prisma.organization.findUniqueOrThrow({ where: { id: response.body.data.id } })).sector).toBe('PUBLIC')
  })
})

describe('what staff and parents see', () => {
  it('lists overdue students for staff with payments, suspended first, and only to them', async () => {
    await payInvoice({ email: 'stranger@student.test', invoiceId: world.strangerInvoice.id })
    setDay(addDays({ day: artaDue, days: 31 }))
    await prisma.invoice.update({ where: { id: world.besaInvoice.id }, data: { due_date: new Date(`${addDays({ day: artaDue, days: 20 })}T00:00:00.000Z`) } })

    const overdue = await as({ email: 'accountant@oxford.test', url: org('payments/overdue-students') })

    expect(overdue.status).toBe(200)
    expect(overdue.body.data.map((row: { student: { first_name: string }; status: string }) => [row.student.first_name, row.status])).toEqual([
      ['Arta', 'SUSPENDED'],
      ['Besa', 'GRACE'],
    ])
    expect(overdue.body.data[0]).toMatchObject({ outstanding: [{ currency: 'EUR', amount_minor: 10_000 }], overdue_since: artaDue })
    expect((await as({ email: 'registrar@oxford.test', url: org('payments/overdue-students') })).status).toBe(403)
    expect((await as({ email: 'parent@family.test', url: org('payments/overdue-students') })).status).toBe(403)
  })

  it('shows a parent the child’s status and balance, and nobody else’s child', async () => {
    setDay(addDays({ day: artaDue, days: 31 }))

    const arta = await as({ email: 'parent@family.test', url: org(`me/children/${world.arta.id}/access`) })
    const stranger = await as({ email: 'parent@family.test', url: org(`me/children/${world.stranger.id}/access`) })

    expect(arta.body.data).toMatchObject({ status: 'SUSPENDED', outstanding: [{ currency: 'EUR', amount_minor: 10_000 }], suspends_on: getSuspensionDay(artaDue) })
    expect(stranger.status).toBe(404)
  })
})

describe('monthly and yearly courses', () => {
  const enrolStudent = async ({ paymentType, amountMinor }: { paymentType: 'MONTHLY' | 'YEARLY'; amountMinor: number }) => {
    const user = await createUser({ email: 'dina@student.test' })
    await prisma.membership.create({ data: { user_id: user.id, organization_id: world.organization.id, role: 'STUDENT' } })
    const student = await prisma.student.create({ data: { organization_id: world.organization.id, first_name: 'Dina', last_name: 'Berisha', student_number: 'STU-9', user_id: user.id } })
    const course = await prisma.course.create({ data: { organization_id: world.organization.id, name: `Music ${paymentType}`, level: 'A1', department_id: world.course.department_id } })
    await prisma.coursePaymentPlan.create({ data: { course_id: course.id, version: 1, payment_type: paymentType, amount_minor: amountMinor, currency: 'EUR' } })
    const group = await prisma.group.create({ data: { organization_id: world.organization.id, course_id: course.id, name: 'Group M', academic_year_id: world.group.academic_year_id } })
    const enrolment = await prisma.groupEnrolment.create({ data: { group_id: group.id, student_id: student.id, enrolled_on: new Date('2026-11-10T00:00:00.000Z') } })
    const issue = (today: string) => prisma.$transaction((tx) => issueInvoicesForEnrolment({ tx, enrolmentId: enrolment.id, today }))
    const invoices = () => prisma.invoice.findMany({ where: { student_id: student.id }, orderBy: { due_date: 'asc' } })
    return { student, issue, invoices }
  }

  it('suspends for an unpaid month, and paying the oldest month restores access while the next is still in its grace period', async () => {
    const dina = await enrolStudent({ paymentType: 'MONTHLY', amountMinor: 4_000 })
    setDay('2027-01-05')
    await dina.issue('2027-01-05')
    const [november, december, january] = await dina.invoices()

    expect([november, december, january].map((invoice) => invoice?.period_key)).toEqual(['m:2026-11', 'm:2026-12', 'm:2027-01'])
    // November fell due on the 17th, so its grace period ended on 17 December; December's is still running
    expect((await mySchool('dina@student.test')).status).toBe(402)

    await payInvoice({ email: 'dina@student.test', invoiceId: november.id })
    const access = await as({ email: 'dina@student.test', url: org('me/access') })

    expect(access.body.data).toMatchObject({ status: 'GRACE', overdue_since: toDay(december.due_date), outstanding: [{ currency: 'EUR', amount_minor: 8_000 }] })
    expect((await mySchool('dina@student.test')).status).toBe(200)
  })

  it('suspends for an unpaid year 31 days after it falls due, restores on payment, and invoices the next year on its anniversary', async () => {
    const dina = await enrolStudent({ paymentType: 'YEARLY', amountMinor: 30_000 })
    await dina.issue('2026-11-10')
    const [year] = await dina.invoices()
    const due = toDay(year.due_date)

    setDay(addDays({ day: due, days: 30 }))
    expect((await mySchool('dina@student.test')).status).toBe(200)
    setDay(addDays({ day: due, days: 31 }))
    expect((await mySchool('dina@student.test')).status).toBe(402)

    await payInvoice({ email: 'dina@student.test', invoiceId: year.id })
    expect((await mySchool('dina@student.test')).status).toBe(200)

    setDay('2027-11-10')
    await dina.issue('2027-11-10')
    expect((await dina.invoices()).map((invoice) => [invoice.period_key, invoice.status])).toEqual([
      ['y:2026', 'PAID'],
      ['y:2027', 'OPEN'],
    ])
    expect((await as({ email: 'dina@student.test', url: org('me/access') })).body.data.status).toBe('ACTIVE')
  })
})
