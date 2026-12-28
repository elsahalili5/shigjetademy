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

const send = async ({ email, method = 'get', url, body = {} }: { email: string; method?: 'get' | 'post'; url: string; body?: object }) => {
  const call = request(app)[method](url).set('Authorization', await loginAs(email))
  return method === 'post' ? call.send(body) : call
}

const pay = async ({ email, invoiceId, route }: { email: string; invoiceId: string; route: string }) => {
  await send({ email, method: 'post', url: org(`${route}/${invoiceId}/checkout`) })
  const payment = await prisma.payment.findFirstOrThrow({ where: { invoice_id: invoiceId } })
  const { body, signature } = signedWebhook({ id: `evt_${payment.id}`, type: 'succeeded', paymentId: payment.id, amountMinor: payment.amount_minor, currency: payment.currency })
  await request(app).post('/api/webhooks/stripe').set('Content-Type', 'application/json').set('stripe-signature', signature).send(body)
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-10T10:00:00.000Z'))
  world = await createPaymentWorld()
  fake = createFakePaymentProvider()
  setPaymentProvider(fake.provider)
  await pay({ email: 'arta@student.test', invoiceId: world.artaInvoice.id, route: 'me/invoices' })
  vi.setSystemTime(new Date('2026-11-10T11:00:00.000Z'))
  await pay({ email: 'parent@family.test', invoiceId: world.besaInvoice.id, route: `me/children/${world.besa.id}/invoices` })
  vi.setSystemTime(new Date('2026-11-10T12:00:00.000Z'))
  await send({ email: 'accountant@oxford.test', method: 'post', url: org(`invoices/${world.artaInvoice.id}/refund`), body: { amount_minor: 2_500 } })
})

afterEach(() => {
  setPaymentProvider(undefined)
  vi.useRealTimers()
})

describe('the institution’s payments', () => {
  it('adds up collected, refunded, the 3% fee kept and what is payable to the institution', async () => {
    const response = await send({ email: 'accountant@oxford.test', url: org('payments/summary') })

    expect(response.status).toBe(200)
    // €200.00 collected, €25.00 given back; the fee €6.00 less €0.75 reversed; payable €194.00 less €24.25
    expect(response.body.data.totals).toEqual([{ currency: 'EUR', collected_minor: 20_000, refunded_minor: 2_500, fee_minor: 525, payable_minor: 16_975 }])
  })

  it('lists payments and refunds newest first, each with who paid and the fee split at the time', async () => {
    const response = await send({ email: 'owner@oxford.test', url: org('payments/transactions') })

    expect(response.body.data.map((row: { kind: string }) => row.kind)).toEqual(['REFUND', 'PAYMENT', 'PAYMENT'])
    expect(response.body.data[0]).toMatchObject({ gross_minor: -2_500, fee_minor: -75, net_minor: -2_425, student: { first_name: 'Arta' } })
    expect(response.body.data[1]).toMatchObject({ gross_minor: 10_000, fee_minor: 300, net_minor: 9_700, fee_rate_bps: 300, student: { first_name: 'Besa' }, payer: { first_name: 'Test' }, organization: { name: 'Oxford Academy' } })
  })

  it('pages with a limit and a before cursor', async () => {
    const first = await send({ email: 'owner@oxford.test', url: org('payments/transactions?limit=2') })
    const next = await send({ email: 'owner@oxford.test', url: org(`payments/transactions?limit=2&before=${encodeURIComponent(first.body.data[1].created_at)}`) })

    expect(first.body.data).toHaveLength(2)
    expect(next.body.data).toHaveLength(1)
    expect(next.body.data[0].id).not.toBe(first.body.data[0].id)
  })

  it('is for staff with MANAGE_PAYMENTS only', async () => {
    for (const email of ['arta@student.test', 'parent@family.test', 'registrar@oxford.test']) {
      expect((await send({ email, url: org('payments/summary') })).status).toBe(403)
      expect((await send({ email, url: org('payments/transactions') })).status).toBe(403)
    }
  })

  it('never shows another organization’s money', async () => {
    const outsider = await createUser({ email: 'owner@other.test' })
    const other = await createOrganization({ name: 'Other School', ownerId: outsider.id })

    const own = await send({ email: 'owner@other.test', url: `/api/organizations/${other.id}/payments/summary` })
    const ownRows = await send({ email: 'owner@other.test', url: `/api/organizations/${other.id}/payments/transactions` })
    const foreign = await send({ email: 'owner@other.test', url: org('payments/summary') })
    const foreignRows = await send({ email: 'owner@other.test', url: org('payments/transactions') })

    expect(own.body.data.totals).toEqual([])
    expect(ownRows.body.data).toEqual([])
    expect([403, 404]).toContain(foreign.status)
    expect([403, 404]).toContain(foreignRows.status)
  })
})

describe('the platform’s payments', () => {
  beforeEach(async () => {
    await createUser({ email: 'admin@platform.test', isPlatformAdmin: true })
  })

  it('shows platform admins the totals and each institution’s share', async () => {
    const response = await send({ email: 'admin@platform.test', url: '/api/platform/payments/summary' })

    expect(response.status).toBe(200)
    expect(response.body.data.totals).toEqual([{ currency: 'EUR', collected_minor: 20_000, refunded_minor: 2_500, fee_minor: 525, payable_minor: 16_975 }])
    expect(response.body.data.organizations).toEqual([{ organization: { id: world.organization.id, name: 'Oxford Academy' }, totals: response.body.data.totals }])
    // The last 12 months, newest first; everything here happened this month
    expect(response.body.data.months).toHaveLength(12)
    expect(response.body.data.months[0]).toEqual({ month: '2026-11', totals: response.body.data.totals })
    expect(response.body.data.months[1]).toEqual({ month: '2026-10', totals: [] })
  })

  it('lists every institution’s transactions', async () => {
    const response = await send({ email: 'admin@platform.test', url: '/api/platform/payments/transactions' })

    expect(response.status).toBe(200)
    expect(response.body.data).toHaveLength(3)
  })

  it('is closed to school owners and staff', async () => {
    for (const email of ['owner@oxford.test', 'accountant@oxford.test']) {
      expect((await send({ email, url: '/api/platform/payments/summary' })).status).toBe(403)
      expect((await send({ email, url: '/api/platform/payments/transactions' })).status).toBe(403)
    }
  })
})
