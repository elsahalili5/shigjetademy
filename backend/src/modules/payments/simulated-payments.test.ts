import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createPaymentWorld } from '../../../test/payment-world.ts'
import type { PaymentWorld } from '../../../test/payment-world.ts'
import { setPaymentProvider } from './provider-registry.ts'
import { createSimulatedProvider } from './simulated-provider.ts'

let world: PaymentWorld

const startCheckout = async () => {
  const response = await request(app).post(`/api/organizations/${world.organization.id}/me/invoices/${world.artaInvoice.id}/checkout`).set('Authorization', await world.login('arta@student.test'))
  return new URL(response.body.data.url)
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-10T10:00:00.000Z'))
  world = await createPaymentWorld()
  setPaymentProvider(createSimulatedProvider())
})

afterEach(() => {
  setPaymentProvider(undefined)
  vi.useRealTimers()
})

describe('the simulated payment provider', () => {
  it('opens a local page for the checkout, and a successful payment goes through the real webhook code: invoice paid, 3% fee in the ledger', async () => {
    const checkout = await startCheckout()
    const page = await request(app).get(`${checkout.pathname}${checkout.search}`)
    expect(page.status).toBe(200)
    expect(page.text).toContain('Test mode: nothing is charged.')

    const done = await request(app).get(`${checkout.pathname}/complete${checkout.search}&outcome=succeeded`)

    expect(done.status).toBe(302)
    expect(done.headers.location).toContain('/dashboard/my-payments?payment=success')
    expect(await prisma.invoice.findUniqueOrThrow({ where: { id: world.artaInvoice.id } })).toMatchObject({ status: 'PAID' })
    expect(await prisma.ledgerEntry.findFirstOrThrow({ where: { invoice_id: world.artaInvoice.id } })).toMatchObject({ gross_minor: 10_000, fee_minor: 300, net_minor: 9_700 })
  })

  it('leaves the invoice open and takes no fee when the simulated payment fails', async () => {
    const checkout = await startCheckout()

    const done = await request(app).get(`${checkout.pathname}/complete${checkout.search}&outcome=failed`)

    expect(done.headers.location).toContain('payment=cancelled')
    expect(await prisma.invoice.findUniqueOrThrow({ where: { id: world.artaInvoice.id } })).toMatchObject({ status: 'OPEN' })
    expect(await prisma.ledgerEntry.count()).toBe(0)
  })

  it('counts a payment once however often the button is pressed', async () => {
    const checkout = await startCheckout()
    const url = `${checkout.pathname}/complete${checkout.search}&outcome=succeeded`

    await request(app).get(url)
    await request(app).get(url)

    expect(await prisma.ledgerEntry.count()).toBe(1)
  })

  it('never redirects anywhere but our own site', async () => {
    const checkout = await startCheckout()
    const evil = `${checkout.pathname}/complete?success=${encodeURIComponent('https://evil.example/x')}&cancel=${encodeURIComponent('https://evil.example/y')}&outcome=succeeded`

    expect((await request(app).get(evil)).status).toBe(400)
    expect(await prisma.ledgerEntry.count()).toBe(0)
  })

  it('answers 404 when another provider is in use, so the pages exist only in simulated mode', async () => {
    const checkout = await startCheckout()
    setPaymentProvider(null)

    expect((await request(app).get(`${checkout.pathname}${checkout.search}`)).status).toBe(404)
    expect((await request(app).get(`${checkout.pathname}/complete${checkout.search}&outcome=succeeded`)).status).toBe(404)
  })
})
