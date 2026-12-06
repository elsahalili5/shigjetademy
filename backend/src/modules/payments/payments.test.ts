import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createFakePaymentProvider, signedWebhook } from '../../../test/fake-payment-provider.ts'
import type { FakeEvent } from '../../../test/fake-payment-provider.ts'
import { createPaymentWorld } from '../../../test/payment-world.ts'
import type { PaymentWorld } from '../../../test/payment-world.ts'
import { setPaymentProvider } from './provider-registry.ts'

let world: PaymentWorld
let fake: ReturnType<typeof createFakePaymentProvider>

const org = (route: string) => `/api/organizations/${world.organization.id}/${route}`

const as = async ({ email, method, url }: { email: string; method: 'get' | 'post'; url: string }) => request(app)[method](url).set('Authorization', await world.login(email))

const sendWebhook = (event: FakeEvent, options?: { isTampered?: boolean }) => {
  const { body, signature } = signedWebhook(event, options)
  return request(app).post('/api/webhooks/stripe').set('Content-Type', 'application/json').set('stripe-signature', signature).send(body)
}

const startedPayment = async (invoiceId: string) => prisma.payment.findFirstOrThrow({ where: { invoice_id: invoiceId }, orderBy: { created_at: 'desc' } })

/** A webhook for a payment, paid in full by default */
const paidEvent = (payment: { id: string; amount_minor: number; currency: string }, overrides: Partial<FakeEvent> = {}): FakeEvent => ({
  id: `evt_${payment.id}`,
  type: 'succeeded',
  paymentId: payment.id,
  amountMinor: payment.amount_minor,
  currency: payment.currency,
  ...overrides,
})

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-10T10:00:00.000Z'))
  world = await createPaymentWorld()
  fake = createFakePaymentProvider()
  setPaymentProvider(fake.provider)
})

afterEach(() => {
  setPaymentProvider(undefined)
  vi.useRealTimers()
})

describe('managing invoices', () => {
  it('lets staff with MANAGE_PAYMENTS and the owner read the organization’s invoices, with their status', async () => {
    const accountant = await as({ email: 'accountant@oxford.test', method: 'get', url: org('invoices') })
    const owner = await as({ email: 'owner@oxford.test', method: 'get', url: org('invoices') })

    expect(accountant.status).toBe(200)
    expect(accountant.body.data).toHaveLength(3)
    expect(owner.body.data).toHaveLength(3)
    expect(accountant.body.data[0]).toMatchObject({ description: 'Mathematics · Group A · Course fee', amount_minor: 10_000, currency: 'EUR', status: 'OPEN', is_overdue: false, has_pending_payment: false })
  })

  it('shows an invoice as overdue once its due date has passed', async () => {
    vi.setSystemTime(new Date('2026-11-20T10:00:00.000Z'))

    const response = await as({ email: 'owner@oxford.test', method: 'get', url: org('invoices') })

    expect(response.body.data.every((invoice: { is_overdue: boolean }) => invoice.is_overdue)).toBe(true)
  })

  it('narrows the list by status and student', async () => {
    await prisma.invoice.update({ where: { id: world.artaInvoice.id }, data: { status: 'PAID', paid_at: new Date() } })

    const open = await as({ email: 'owner@oxford.test', method: 'get', url: org('invoices?status=OPEN') })
    const mine = await as({ email: 'owner@oxford.test', method: 'get', url: org(`invoices?student_id=${world.besa.id}`) })

    expect(open.body.data).toHaveLength(2)
    expect(mine.body.data).toEqual([expect.objectContaining({ id: world.besaInvoice.id })])
  })

  it('keeps invoices from staff without MANAGE_PAYMENTS, lecturers, students and parents', async () => {
    for (const email of ['registrar@oxford.test', 'arta@student.test', 'parent@family.test']) {
      expect((await as({ email, method: 'get', url: org('invoices') })).status, email).toBe(403)
    }
  })

  it('voids an unpaid invoice, keeping the row and stopping it being paid', async () => {
    const response = await as({ email: 'accountant@oxford.test', method: 'post', url: org(`invoices/${world.artaInvoice.id}/void`) })

    expect(response.status).toBe(200)
    expect(response.body.data).toMatchObject({ status: 'VOID' })
    expect(await prisma.invoice.count()).toBe(3)
    expect((await as({ email: 'arta@student.test', method: 'post', url: org(`me/invoices/${world.artaInvoice.id}/checkout`) })).status).toBe(409)
  })

  it('refuses to void a paid or already void invoice, or one being paid', async () => {
    await prisma.invoice.update({ where: { id: world.artaInvoice.id }, data: { status: 'PAID', paid_at: new Date() } })
    await as({ email: 'accountant@oxford.test', method: 'post', url: org(`invoices/${world.besaInvoice.id}/void`) })
    await as({ email: 'parent@family.test', method: 'post', url: org(`me/children/${world.besa.id}/invoices/${world.besaInvoice.id}/checkout`) })

    expect((await as({ email: 'accountant@oxford.test', method: 'post', url: org(`invoices/${world.artaInvoice.id}/void`) })).status).toBe(409)
    expect((await as({ email: 'accountant@oxford.test', method: 'post', url: org(`invoices/${world.besaInvoice.id}/void`) })).status).toBe(409)

    await as({ email: 'parent@family.test', method: 'post', url: org(`me/children/${world.arta.id}/invoices/${world.strangerInvoice.id}/checkout`) })
    await as({ email: 'other@family.test', method: 'post', url: org(`me/children/${world.stranger.id}/invoices/${world.strangerInvoice.id}/checkout`) })
    const inProgress = await as({ email: 'accountant@oxford.test', method: 'post', url: org(`invoices/${world.strangerInvoice.id}/void`) })
    expect(inProgress.status).toBe(409)
    expect(inProgress.body.error).toContain('in progress')
  })

  it('never voids another organization’s invoice', async () => {
    const other = await prisma.organization.create({ data: { name: 'Yllka', type: 'ACADEMY', country: 'XK', currency: 'EUR' } })
    const response = await request(app)
      .post(`/api/organizations/${other.id}/invoices/${world.artaInvoice.id}/void`)
      .set('Authorization', await world.login('owner@oxford.test'))

    expect(response.status).toBe(403)
    expect((await prisma.invoice.findUniqueOrThrow({ where: { id: world.artaInvoice.id } })).status).toBe('OPEN')
  })
})

describe('what students and parents read', () => {
  it('shows a student their own invoices only', async () => {
    const response = await as({ email: 'arta@student.test', method: 'get', url: org('me/invoices') })

    expect(response.body.data).toEqual([expect.objectContaining({ id: world.artaInvoice.id, student: expect.objectContaining({ first_name: 'Arta' }) })])
  })

  it('shows a parent each linked child’s invoices apart, including a child with no login', async () => {
    const besa = await as({ email: 'parent@family.test', method: 'get', url: org(`me/children/${world.besa.id}/invoices`) })
    const arta = await as({ email: 'parent@family.test', method: 'get', url: org(`me/children/${world.arta.id}/invoices`) })

    expect(besa.body.data).toEqual([expect.objectContaining({ id: world.besaInvoice.id })])
    expect(arta.body.data).toEqual([expect.objectContaining({ id: world.artaInvoice.id })])
  })

  it('answers 404 for a child who is not the parent’s, and 403 for the wrong role', async () => {
    expect((await as({ email: 'parent@family.test', method: 'get', url: org(`me/children/${world.stranger.id}/invoices`) })).status).toBe(404)
    expect((await as({ email: 'arta@student.test', method: 'get', url: org(`me/children/${world.arta.id}/invoices`) })).status).toBe(403)
    expect((await as({ email: 'parent@family.test', method: 'get', url: org('me/invoices') })).status).toBe(403)
  })
})

describe('starting a payment', () => {
  it('sends a student back to their payments page and a parent back to the child’s payments tab', async () => {
    await as({ email: 'arta@student.test', method: 'post', url: org(`me/invoices/${world.artaInvoice.id}/checkout`) })
    await as({ email: 'parent@family.test', method: 'post', url: org(`me/children/${world.besa.id}/invoices/${world.besaInvoice.id}/checkout`) })

    expect(fake.checkouts[0]?.successUrl).toMatch(/\/dashboard\/my-payments\?payment=success$/)
    expect(fake.checkouts[1]?.cancelUrl).toMatch(new RegExp(`/dashboard/my-children/${world.besa.id}\\?tab=payments&payment=cancelled$`))
  })

  it('hands out a payment form for the page instead of a link when the provider shows it inside our page, the same one again for a second click', async () => {
    fake.useEmbeddedCheckout(true)

    const first = await as({ email: 'arta@student.test', method: 'post', url: org(`me/invoices/${world.artaInvoice.id}/checkout`) })
    const second = await as({ email: 'arta@student.test', method: 'post', url: org(`me/invoices/${world.artaInvoice.id}/checkout`) })

    expect(first.body.data).toEqual({ url: null, client_secret: expect.stringMatching(/^secret_/) })
    expect(second.body.data).toEqual(first.body.data)
    expect(fake.checkouts).toHaveLength(1)
  })

  it('opens a hosted checkout for the invoice’s own amount and currency, and leaves it unpaid', async () => {
    const response = await as({ email: 'arta@student.test', method: 'post', url: org(`me/invoices/${world.artaInvoice.id}/checkout`) })

    const payment = await startedPayment(world.artaInvoice.id)
    expect(response.status).toBe(200)
    expect(response.body.data.url).toBe(`https://checkout.fake.test/${payment.id}`)
    expect(fake.checkouts[0]).toMatchObject({ amountMinor: 10_000, currency: 'EUR', paymentId: payment.id })
    expect(payment).toMatchObject({ status: 'PENDING', amount_minor: 10_000, student_id: world.arta.id, provider: 'FAKE', provider_checkout_id: `cs_fake_${payment.id}` })
    // The browser coming back is not a confirmation: the invoice is still open, with no commission
    expect((await prisma.invoice.findUniqueOrThrow({ where: { id: world.artaInvoice.id } })).status).toBe('OPEN')
    expect(await prisma.ledgerEntry.count()).toBe(0)
  })

  it('lets a parent pay for a child, even one with no login, recording the parent as the payer', async () => {
    const response = await as({ email: 'parent@family.test', method: 'post', url: org(`me/children/${world.besa.id}/invoices/${world.besaInvoice.id}/checkout`) })

    expect(response.status).toBe(200)
    const payment = await startedPayment(world.besaInvoice.id)
    expect(payment).toMatchObject({ student_id: world.besa.id, guardian_id: world.guardian.id })
    expect(payment.payer_user_id).toBe((await prisma.user.findFirstOrThrow({ where: { email: 'parent@family.test' } })).id)
  })

  it('takes the amount from the server, never from the request', async () => {
    await request(app)
      .post(org(`me/invoices/${world.artaInvoice.id}/checkout`))
      .set('Authorization', await world.login('arta@student.test'))
      .send({ amount_minor: 1, currency: 'USD' })

    expect(fake.checkouts[0]).toMatchObject({ amountMinor: 10_000, currency: 'EUR' })
  })

  it('hands out the same open checkout again instead of starting a second one', async () => {
    const first = await as({ email: 'arta@student.test', method: 'post', url: org(`me/invoices/${world.artaInvoice.id}/checkout`) })
    const second = await as({ email: 'arta@student.test', method: 'post', url: org(`me/invoices/${world.artaInvoice.id}/checkout`) })

    expect(second.body.data.url).toBe(first.body.data.url)
    expect(await prisma.payment.count({ where: { invoice_id: world.artaInvoice.id } })).toBe(1)
  })

  it('refuses an invoice that belongs to someone else', async () => {
    expect((await as({ email: 'arta@student.test', method: 'post', url: org(`me/invoices/${world.besaInvoice.id}/checkout`) })).status).toBe(404)
    expect((await as({ email: 'parent@family.test', method: 'post', url: org(`me/children/${world.arta.id}/invoices/${world.strangerInvoice.id}/checkout`) })).status).toBe(404)
    expect((await as({ email: 'parent@family.test', method: 'post', url: org(`me/children/${world.stranger.id}/invoices/${world.strangerInvoice.id}/checkout`) })).status).toBe(404)
    expect(await prisma.payment.count()).toBe(0)
  })

  it('refuses an invoice already paid, and staff who are not the payer', async () => {
    await prisma.invoice.update({ where: { id: world.artaInvoice.id }, data: { status: 'PAID', paid_at: new Date() } })

    expect((await as({ email: 'arta@student.test', method: 'post', url: org(`me/invoices/${world.artaInvoice.id}/checkout`) })).status).toBe(409)
    expect((await as({ email: 'owner@oxford.test', method: 'post', url: org(`me/invoices/${world.besaInvoice.id}/checkout`) })).status).toBe(403)
  })

  it('answers 503 when no provider is configured, and starts nothing', async () => {
    setPaymentProvider(null)

    expect((await as({ email: 'arta@student.test', method: 'post', url: org(`me/invoices/${world.artaInvoice.id}/checkout`) })).status).toBe(503)
    expect(await prisma.payment.count()).toBe(0)
  })

  it('marks the attempt failed and answers 502 when the provider cannot open a checkout', async () => {
    fake.failNextCheckouts(true)

    const response = await as({ email: 'arta@student.test', method: 'post', url: org(`me/invoices/${world.artaInvoice.id}/checkout`) })

    expect(response.status).toBe(502)
    expect((await startedPayment(world.artaInvoice.id)).status).toBe('FAILED')
    expect((await prisma.invoice.findUniqueOrThrow({ where: { id: world.artaInvoice.id } })).status).toBe('OPEN')
  })

  it('takes no payments for an organization that only pays a subscription', async () => {
    await prisma.organizationBilling.create({ data: { organization_id: world.organization.id, billing_model: 'SUBSCRIPTION' } })

    expect((await as({ email: 'arta@student.test', method: 'post', url: org(`me/invoices/${world.artaInvoice.id}/checkout`) })).status).toBe(403)
  })
})

describe('the provider’s webhook', () => {
  const pay = async () => {
    await as({ email: 'arta@student.test', method: 'post', url: org(`me/invoices/${world.artaInvoice.id}/checkout`) })
    return startedPayment(world.artaInvoice.id)
  }

  it('marks the invoice paid and keeps 3%: a €100.00 payment gives €3.00 to the platform and €97.00 to the institution', async () => {
    const payment = await pay()

    const response = await sendWebhook(paidEvent(payment))

    expect(response.status).toBe(200)
    expect(response.body.outcome).toBe('paid')
    expect(await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })).toMatchObject({ status: 'SUCCEEDED', provider_payment_id: `pi_fake_${payment.id}` })
    expect(await prisma.invoice.findUniqueOrThrow({ where: { id: world.artaInvoice.id } })).toMatchObject({ status: 'PAID' })
    expect(await prisma.ledgerEntry.findMany()).toEqual([
      expect.objectContaining({ organization_id: world.organization.id, payment_id: payment.id, kind: 'PAYMENT', gross_minor: 10_000, fee_minor: 300, net_minor: 9_700, fee_rate_bps: 300, currency: 'EUR' }),
    ])
  })

  it('records the commission once when the same event is delivered again', async () => {
    const payment = await pay()

    await sendWebhook(paidEvent(payment))
    const again = await sendWebhook(paidEvent(payment))

    expect(again.status).toBe(200)
    expect(again.body.outcome).toBe('duplicate')
    expect(await prisma.ledgerEntry.count()).toBe(1)
    expect(await prisma.paymentWebhookEvent.count()).toBe(1)
  })

  it('records the commission once when two events report the same payment, or both arrive at once', async () => {
    const payment = await pay()

    await Promise.all([sendWebhook(paidEvent(payment, { id: 'evt_a' })), sendWebhook(paidEvent(payment, { id: 'evt_b' }))])
    const late = await sendWebhook(paidEvent(payment, { id: 'evt_c' }))

    expect(await prisma.ledgerEntry.count()).toBe(1)
    expect(['already_processed', 'duplicate']).toContain(late.body.outcome)
  })

  it('refuses a webhook with a wrong or missing signature, and changes and stores nothing', async () => {
    const payment = await pay()

    const wrong = await sendWebhook(paidEvent(payment), { isTampered: true })
    const missing = await request(app).post('/api/webhooks/stripe').set('Content-Type', 'application/json').send(JSON.stringify(paidEvent(payment)))

    expect(wrong.status).toBe(400)
    expect(missing.status).toBe(400)
    expect((await prisma.invoice.findUniqueOrThrow({ where: { id: world.artaInvoice.id } })).status).toBe('OPEN')
    expect(await prisma.paymentWebhookEvent.count()).toBe(0)
    expect(await prisma.ledgerEntry.count()).toBe(0)
  })

  it('takes no commission on a failed payment, and lets the invoice be paid later', async () => {
    const payment = await pay()

    const failed = await sendWebhook(paidEvent(payment, { type: 'failed', reason: 'Card declined' }))

    expect(failed.body.outcome).toBe('failed')
    expect(await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })).toMatchObject({ status: 'FAILED', failure_reason: 'Card declined' })
    expect(await prisma.ledgerEntry.count()).toBe(0)
    expect((await prisma.invoice.findUniqueOrThrow({ where: { id: world.artaInvoice.id } })).status).toBe('OPEN')
    expect((await as({ email: 'arta@student.test', method: 'post', url: org(`me/invoices/${world.artaInvoice.id}/checkout`) })).status).toBe(200)
  })

  it('does not let a later failure undo a payment that succeeded', async () => {
    const payment = await pay()
    await sendWebhook(paidEvent(payment))

    await sendWebhook(paidEvent(payment, { id: 'evt_late', type: 'failed' }))

    expect((await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })).status).toBe('SUCCEEDED')
    expect(await prisma.ledgerEntry.count()).toBe(1)
  })

  it('does not count a payment whose amount or currency differs from what was asked', async () => {
    const payment = await pay()

    const less = await sendWebhook(paidEvent(payment, { id: 'evt_less', amountMinor: 100 }))
    const other = await sendWebhook(paidEvent(payment, { id: 'evt_cur', currency: 'USD' }))
    const silent = await sendWebhook(paidEvent(payment, { id: 'evt_none', amountMinor: null }))

    expect([less.body.outcome, other.body.outcome, silent.body.outcome]).toEqual(['mismatch', 'mismatch', 'mismatch'])
    expect((await prisma.invoice.findUniqueOrThrow({ where: { id: world.artaInvoice.id } })).status).toBe('OPEN')
    expect(await prisma.ledgerEntry.count()).toBe(0)
  })

  it('does not count a payment reported on a different checkout than the one opened', async () => {
    const payment = await pay()

    const response = await sendWebhook(paidEvent(payment, { checkoutId: 'cs_someone_elses' }))

    expect(response.body.outcome).toBe('mismatch')
    expect(await prisma.ledgerEntry.count()).toBe(0)
  })

  it('acknowledges an event for a payment we do not know without changing anything', async () => {
    const response = await sendWebhook({ id: 'evt_x', type: 'succeeded', paymentId: '6b0d3a52-2f15-4a39-a5d1-0c3a4a3a9a11', amountMinor: 10_000, currency: 'EUR' })

    expect(response.status).toBe(200)
    expect(response.body.outcome).toBe('unknown_payment')
    expect(await prisma.ledgerEntry.count()).toBe(0)
  })

  it('takes no commission when a second payment arrives for an invoice already paid, and flags it for review', async () => {
    const first = await pay()
    await sendWebhook(paidEvent(first))
    const second = await prisma.payment.create({ data: { organization_id: world.organization.id, invoice_id: world.artaInvoice.id, student_id: world.arta.id, provider: 'FAKE', amount_minor: 10_000, currency: 'EUR', provider_checkout_id: 'cs_fake_second' } })

    const response = await sendWebhook(paidEvent(second, { checkoutId: 'cs_fake_second' }))

    expect(response.body.outcome).toBe('invoice_not_open')
    expect(await prisma.ledgerEntry.count()).toBe(1)
    expect(await prisma.payment.findUniqueOrThrow({ where: { id: second.id } })).toMatchObject({ status: 'PENDING', failure_reason: expect.stringContaining('Needs a refund') })
  })

  it('uses the rate the organization has when the payment succeeds, and keeps an earlier entry as it was', async () => {
    const first = await pay()
    await sendWebhook(paidEvent(first))
    await prisma.organization.update({ where: { id: world.organization.id }, data: { fee_rate_bps: 500 } })
    await as({ email: 'parent@family.test', method: 'post', url: org(`me/children/${world.besa.id}/invoices/${world.besaInvoice.id}/checkout`) })
    const second = await startedPayment(world.besaInvoice.id)

    await sendWebhook(paidEvent(second))

    const entries = await prisma.ledgerEntry.findMany({ orderBy: { created_at: 'asc' } })
    expect(entries.map((entry) => [entry.fee_rate_bps, entry.fee_minor, entry.net_minor])).toEqual([
      [300, 300, 9_700],
      [500, 500, 9_500],
    ])
  })

  it('answers 503 when no provider is configured', async () => {
    setPaymentProvider(null)

    expect((await request(app).post('/api/webhooks/stripe').set('Content-Type', 'application/json').send('{}')).status).toBe(503)
  })

  it('needs no login: it is trusted by its signature alone', async () => {
    const payment = await pay()

    expect((await sendWebhook(paidEvent(payment))).status).toBe(200)
  })
})
