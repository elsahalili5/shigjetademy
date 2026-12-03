import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createFakePaymentProvider, signedWebhook } from '../../../test/fake-payment-provider.ts'
import { createOrganization, createUser, loginAs } from '../../../test/factories.ts'
import { createPaymentWorld } from '../../../test/payment-world.ts'
import type { PaymentWorld } from '../../../test/payment-world.ts'
import { setPaymentProvider } from './provider-registry.ts'

let world: PaymentWorld
let fake: ReturnType<typeof createFakePaymentProvider>

const org = (route: string) => `/api/organizations/${world.organization.id}/${route}`

const post = async ({ email, url, body = {} }: { email: string; url: string; body?: object }) => request(app).post(url).set('Authorization', await world.login(email)).send(body)

const refund = (invoiceId: string, body: object = {}, email = 'accountant@oxford.test') => post({ email, url: org(`invoices/${invoiceId}/refund`), body })

/** Arta pays her invoice in full: checkout, then the provider's signed confirmation */
const payInvoice = async (invoiceId: string) => {
  await post({ email: 'arta@student.test', url: org(`me/invoices/${invoiceId}/checkout`) })
  const payment = await prisma.payment.findFirstOrThrow({ where: { invoice_id: invoiceId } })
  const { body, signature } = signedWebhook({ id: `evt_${payment.id}`, type: 'succeeded', paymentId: payment.id, amountMinor: payment.amount_minor, currency: payment.currency })
  await request(app).post('/api/webhooks/stripe').set('Content-Type', 'application/json').set('stripe-signature', signature).send(body)
  return prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })
}

const ledgerTotals = async (paymentId: string) => {
  const total = await prisma.ledgerEntry.aggregate({ where: { payment_id: paymentId }, _sum: { gross_minor: true, fee_minor: true, net_minor: true } })
  return { gross: total._sum.gross_minor, fee: total._sum.fee_minor, net: total._sum.net_minor }
}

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

describe('refunding a payment', () => {
  it('gives back a full payment and reverses the whole 3% fee, leaving the ledger at zero', async () => {
    const payment = await payInvoice(world.artaInvoice.id)

    const response = await refund(world.artaInvoice.id)

    expect(response.status).toBe(201)
    expect(response.body.data).toMatchObject({ amount_minor: 10_000, refunded_minor: 10_000 })
    expect(fake.refunds).toEqual([expect.objectContaining({ amountMinor: 10_000, currency: 'EUR', providerPaymentId: payment.provider_payment_id })])
    expect(await ledgerTotals(payment.id)).toEqual({ gross: 0, fee: 0, net: 0 })
    const entry = await prisma.ledgerEntry.findFirstOrThrow({ where: { payment_id: payment.id, kind: 'REFUND' } })
    expect(entry).toMatchObject({ gross_minor: -10_000, fee_minor: -300, net_minor: -9_700, fee_rate_bps: 300 })
  })

  it('reverses the fee in proportion for partial refunds, and the pieces add up to the original fee', async () => {
    const payment = await payInvoice(world.artaInvoice.id)

    expect((await refund(world.artaInvoice.id, { amount_minor: 3_333 })).status).toBe(201)
    expect((await refund(world.artaInvoice.id, { amount_minor: 3_333 })).status).toBe(201)
    const last = await refund(world.artaInvoice.id)

    expect(last.body.data).toMatchObject({ amount_minor: 3_334, refunded_minor: 10_000 })
    expect(await ledgerTotals(payment.id)).toEqual({ gross: 0, fee: 0, net: 0 })
    const entries = await prisma.ledgerEntry.findMany({ where: { payment_id: payment.id, kind: 'REFUND' }, orderBy: { created_at: 'asc' } })
    expect(entries.map((entry) => entry.fee_minor)).toEqual([-100, -100, -100])
  })

  it('keeps a part-refunded invoice paid and shows how much came back', async () => {
    await payInvoice(world.artaInvoice.id)
    await refund(world.artaInvoice.id, { amount_minor: 2_500 })

    const mine = await request(app).get(org('me/invoices')).set('Authorization', await world.login('arta@student.test'))

    expect(mine.body.data[0]).toMatchObject({ status: 'PAID', refunded_minor: 2_500 })
  })

  it('refuses more than is left to refund, and anything after a full refund', async () => {
    await payInvoice(world.artaInvoice.id)

    expect((await refund(world.artaInvoice.id, { amount_minor: 10_001 })).status).toBe(400)
    await refund(world.artaInvoice.id)
    expect((await refund(world.artaInvoice.id)).status).toBe(409)
    expect((await refund(world.artaInvoice.id, { amount_minor: 1 })).status).toBe(409)
    expect(fake.refunds).toHaveLength(1)
  })

  it('refunds only once when two requests race for the same money', async () => {
    const payment = await payInvoice(world.artaInvoice.id)

    const [first, second] = await Promise.all([refund(world.artaInvoice.id), refund(world.artaInvoice.id)])

    expect([first.status, second.status].sort()).toEqual([201, 409])
    expect(fake.refunds).toHaveLength(1)
    expect(await ledgerTotals(payment.id)).toEqual({ gross: 0, fee: 0, net: 0 })
  })

  it('takes nothing back when the provider refuses, and lets staff try again', async () => {
    const payment = await payInvoice(world.artaInvoice.id)
    fake.failNextRefunds(true)

    const failed = await refund(world.artaInvoice.id)

    expect(failed.status).toBe(502)
    expect(await prisma.refund.findFirstOrThrow({ where: { payment_id: payment.id } })).toMatchObject({ status: 'FAILED' })
    expect(await prisma.ledgerEntry.count({ where: { payment_id: payment.id, kind: 'REFUND' } })).toBe(0)
    fake.failNextRefunds(false)
    expect((await refund(world.artaInvoice.id)).status).toBe(201)
    expect(await ledgerTotals(payment.id)).toEqual({ gross: 0, fee: 0, net: 0 })
  })

  it('has nothing to refund on an unpaid invoice', async () => {
    expect((await refund(world.besaInvoice.id)).status).toBe(404)
    expect(fake.refunds).toHaveLength(0)
  })

  it('is for staff with MANAGE_PAYMENTS only, and only in their own organization', async () => {
    await payInvoice(world.artaInvoice.id)
    const stranger = await createUser({ email: 'finance@other.test' })
    await createOrganization({ name: 'Other School', ownerId: stranger.id })

    expect((await refund(world.artaInvoice.id, {}, 'arta@student.test')).status).toBe(403)
    expect((await refund(world.artaInvoice.id, {}, 'parent@family.test')).status).toBe(403)
    expect((await refund(world.artaInvoice.id, {}, 'registrar@oxford.test')).status).toBe(403)
    const foreign = await request(app).post(org(`invoices/${world.artaInvoice.id}/refund`)).set('Authorization', await loginAs('finance@other.test')).send({})
    expect([403, 404]).toContain(foreign.status)
    expect(fake.refunds).toHaveLength(0)
  })

  it('refuses a refund when no payment provider is set up', async () => {
    await payInvoice(world.artaInvoice.id)
    setPaymentProvider(undefined)

    expect((await refund(world.artaInvoice.id)).status).toBe(503)
  })
})
