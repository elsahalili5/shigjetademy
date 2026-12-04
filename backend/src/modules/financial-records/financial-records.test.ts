import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createFakePaymentProvider, signedWebhook } from '../../../test/fake-payment-provider.ts'
import { createOrganization, createUser, loginAs } from '../../../test/factories.ts'
import { createPaymentWorld } from '../../../test/payment-world.ts'
import type { PaymentWorld } from '../../../test/payment-world.ts'
import { setPaymentProvider } from '../payments/provider-registry.ts'

let world: PaymentWorld

const org = (route: string) => `/api/organizations/${world.organization.id}/financial-records${route}`

const call = async ({ email, method = 'get', url, body }: { email: string; method?: 'get' | 'post' | 'put'; url: string; body?: object }) => {
  const pending = request(app)[method](url).set('Authorization', await loginAs(email))
  return method === 'get' ? pending : pending.send(body ?? {})
}

const RANGE = 'from=2026-11-01&to=2026-11-30'

const EXPENSE = { incurred_on: '2026-11-05', category: 'RENT', description: 'November rent', supplier: 'City Properties', amount_minor: 40_000, currency: 'EUR' }

const addExpense = (overrides: object = {}, email = 'accountant@oxford.test') => call({ email, method: 'post', url: org('/expenses'), body: { ...EXPENSE, ...overrides } })

const pay = async ({ email, invoiceId }: { email: string; invoiceId: string }) => {
  await call({ email, method: 'post', url: `/api/organizations/${world.organization.id}/me/invoices/${invoiceId}/checkout` })
  const payment = await prisma.payment.findFirstOrThrow({ where: { invoice_id: invoiceId } })
  const { body, signature } = signedWebhook({ id: `evt_${payment.id}`, type: 'succeeded', paymentId: payment.id, amountMinor: payment.amount_minor, currency: payment.currency })
  await request(app).post('/api/webhooks/stripe').set('Content-Type', 'application/json').set('stripe-signature', signature).send(body)
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-10T10:00:00.000Z'))
  world = await createPaymentWorld()
  setPaymentProvider(createFakePaymentProvider().provider)
  await pay({ email: 'arta@student.test', invoiceId: world.artaInvoice.id })
  vi.setSystemTime(new Date('2026-11-12T10:00:00.000Z'))
  await call({ email: 'accountant@oxford.test', method: 'post', url: `/api/organizations/${world.organization.id}/invoices/${world.artaInvoice.id}/refund`, body: { amount_minor: 2_500 } })
})

afterEach(() => {
  setPaymentProvider(undefined)
  vi.useRealTimers()
})

describe('financial records', () => {
  it('adds up what was collected, refunded, the fee kept and expenses, and what the school is left with', async () => {
    await addExpense()

    const response = await call({ email: 'accountant@oxford.test', url: org(`?${RANGE}`) })

    expect(response.status).toBe(200)
    // €100 paid, €25 given back, fee €3 less €0.75 reversed, €400 of rent: 97 − 24.25 − 400
    expect(response.body.data.totals).toEqual([{ currency: 'EUR', collected_minor: 10_000, refunded_minor: 2_500, fee_minor: 225, expenses_minor: 40_000, result_minor: -32_725 }])
    expect(response.body.data.entries.map((entry: { kind: string }) => entry.kind).sort()).toEqual(['EXPENSE', 'PAYMENT', 'REFUND'])
  })

  it('lists newest first with the student on a payment and the supplier on an expense', async () => {
    await addExpense({ incurred_on: '2026-11-20' })

    const { entries } = (await call({ email: 'owner@oxford.test', url: org(`?${RANGE}`) })).body.data

    expect(entries[0]).toMatchObject({ kind: 'EXPENSE', date: '2026-11-20', party: 'City Properties', category: 'RENT', net_minor: -40_000 })
    expect(entries.find((entry: { kind: string }) => entry.kind === 'PAYMENT')).toMatchObject({ party: 'Arta Gashi', gross_minor: 10_000, fee_minor: 300, net_minor: 9_700 })
  })

  it('counts only what falls in the chosen days', async () => {
    await addExpense({ incurred_on: '2026-10-05' })

    const november = await call({ email: 'owner@oxford.test', url: org(`?${RANGE}`) })
    const october = await call({ email: 'owner@oxford.test', url: org('?from=2026-10-01&to=2026-10-31') })

    expect(november.body.data.totals[0].expenses_minor).toBe(0)
    expect(october.body.data.totals).toEqual([{ currency: 'EUR', collected_minor: 0, refunded_minor: 0, fee_minor: 0, expenses_minor: 40_000, result_minor: -40_000 }])
  })

  it('keeps a voided expense on record, counted nowhere, and refuses to change or void it again', async () => {
    const expenseId = (await addExpense()).body.data.id

    const voided = await call({ email: 'accountant@oxford.test', method: 'post', url: org(`/expenses/${expenseId}/void`) })
    const records = await call({ email: 'accountant@oxford.test', url: org(`?${RANGE}`) })

    expect(voided.body.data.is_voided).toBe(true)
    expect(records.body.data.totals[0].expenses_minor).toBe(0)
    expect(records.body.data.entries.find((entry: { id: string }) => entry.id === expenseId)).toMatchObject({ is_voided: true })
    expect(await prisma.expense.count()).toBe(1)
    expect((await call({ email: 'accountant@oxford.test', method: 'post', url: org(`/expenses/${expenseId}/void`) })).status).toBe(409)
    expect((await call({ email: 'accountant@oxford.test', method: 'put', url: org(`/expenses/${expenseId}`), body: EXPENSE })).status).toBe(409)
  })

  it('edits an expense that is still on record', async () => {
    const expenseId = (await addExpense()).body.data.id

    const response = await call({ email: 'accountant@oxford.test', method: 'put', url: org(`/expenses/${expenseId}`), body: { ...EXPENSE, amount_minor: 45_000, description: 'November rent, corrected' } })

    expect(response.body.data).toMatchObject({ amount_minor: 45_000, description: 'November rent, corrected' })
  })

  it('refuses an expense with no amount, an unknown category or no description', async () => {
    expect((await addExpense({ amount_minor: 0 })).status).toBe(400)
    expect((await addExpense({ category: 'GAMBLING' })).status).toBe(400)
    expect((await addExpense({ description: '  ' })).status).toBe(400)
    expect(await prisma.expense.count()).toBe(0)
  })

  it('exports the lines as a CSV, oldest first, with text that looks like a formula shown as text', async () => {
    await addExpense({ description: '=HYPERLINK("http://evil.example")', supplier: 'Smith, Jones' })

    const response = await call({ email: 'accountant@oxford.test', url: org(`/export?${RANGE}`) })

    expect(response.status).toBe(200)
    expect(response.headers['content-type']).toContain('text/csv')
    expect(response.headers['content-disposition']).toContain('financial-records-2026-11-01-to-2026-11-30.csv')
    const lines = response.text.trim().split('\n')
    expect(lines[0]).toBe('Date,Type,Description,Student or supplier,Category,Currency,Amount,Platform fee,Net to school,Status')
    expect(lines).toHaveLength(4)
    // Oldest first: the expense of the 5th, the payment of the 10th, the refund of the 12th
    expect(lines.map((line) => line.split(',')[1]?.replace(/"/g, ''))).toEqual(['Type', 'Expense', 'Payment', 'Refund'])
    expect(lines[2]).toContain('Arta Gashi')
    expect(lines[2]).toContain(',100.00,3.00,97.00')
    expect(response.text).toContain(`"'=HYPERLINK(""http://evil.example"")"`)
    expect(response.text).toContain('"Smith, Jones"')
    expect(response.text).toContain(',-25.00,-0.75,-24.25')
  })

  it('is for staff with MANAGE_PAYMENTS and the owner only', async () => {
    for (const email of ['arta@student.test', 'parent@family.test', 'registrar@oxford.test']) {
      expect((await call({ email, url: org(`?${RANGE}`) })).status).toBe(403)
      expect((await call({ email, url: org(`/export?${RANGE}`) })).status).toBe(403)
      expect((await addExpense({}, email)).status).toBe(403)
    }
  })

  it('never shows or changes another organization’s records', async () => {
    const expenseId = (await addExpense()).body.data.id
    const stranger = await createUser({ email: 'owner@other.test' })
    const other = await createOrganization({ name: 'Other School', ownerId: stranger.id })
    const theirs = (path: string) => `/api/organizations/${other.id}/financial-records${path}`

    expect((await call({ email: 'owner@other.test', url: theirs(`?${RANGE}`) })).body.data).toEqual({ totals: [], entries: [] })
    expect((await call({ email: 'owner@other.test', url: org(`?${RANGE}`) })).status).toBeGreaterThanOrEqual(403)
    expect((await call({ email: 'owner@other.test', method: 'post', url: theirs(`/expenses/${expenseId}/void`) })).status).toBe(404)
    expect((await call({ email: 'owner@other.test', method: 'put', url: theirs(`/expenses/${expenseId}`), body: EXPENSE })).status).toBe(404)
    expect((await prisma.expense.findUniqueOrThrow({ where: { id: expenseId } })).voided_at).toBeNull()
  })

  it('needs a start and an end date, in order', async () => {
    expect((await call({ email: 'owner@oxford.test', url: org('') })).status).toBe(400)
    expect((await call({ email: 'owner@oxford.test', url: org('?from=2026-12-01&to=2026-11-01') })).status).toBe(400)
  })
})
