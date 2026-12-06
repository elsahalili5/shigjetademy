// The pages a simulated checkout opens: a summary of what is being "paid" and a button to complete or cancel it. Answers 404 unless the simulated provider is the one in use.
import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import type { Request, Response } from 'express'
import { z } from 'zod'
import { prisma } from '@lib/prisma.ts'
import { handlePaymentWebhook } from './payment-webhook.service.ts'
import { getPaymentProvider } from './provider-registry.ts'
import { SIMULATED_PROVIDER, getSimulatedCheckoutId, signSimulatedEvent } from './simulated-provider.ts'

const router = Router()

const paramsSchema = z.object({ paymentId: z.uuid() })

const querySchema = z.object({ success: z.url(), cancel: z.url() })

const appUrl = () => (process.env.APP_URL ?? 'http://localhost:5173').replace(/\/$/, '')

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char)

/** Only our own site is ever redirected to */
const isOurUrl = (url: string) => url.startsWith(`${appUrl()}/`)

type Resolved = { paymentId: string; success: string; cancel: string }

const resolve = (req: Request, res: Response): Resolved | null => {
  if (getPaymentProvider()?.name !== SIMULATED_PROVIDER) {
    res.status(404).send('Not found')
    return null
  }
  const params = paramsSchema.safeParse(req.params)
  const query = querySchema.safeParse(req.query)
  if (!params.success || !query.success || !isOurUrl(query.data.success) || !isOurUrl(query.data.cancel)) {
    res.status(400).send('Bad request')
    return null
  }
  return { paymentId: params.data.paymentId, success: query.data.success, cancel: query.data.cancel }
}

router.get('/payments/:paymentId', async (req, res) => {
  const resolved = resolve(req, res)
  if (!resolved) return
  const payment = await prisma.payment.findUnique({ where: { id: resolved.paymentId }, select: { amount_minor: true, currency: true, invoice: { select: { description: true } } } })
  if (!payment) return res.status(404).send('Not found')
  const query = new URLSearchParams({ success: resolved.success, cancel: resolved.cancel }).toString()
  const amount = new Intl.NumberFormat('en', { style: 'currency', currency: payment.currency }).format(payment.amount_minor / 100)
  return res.status(200).type('html').send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pay · Shigjetademy</title>
<style>
  :root { --ink:#142a3d; --ink-2:#45596c; --ink-3:#66788a; --rule:rgba(20,42,61,.12); --mist:#f5f7f2; --green:#0f7d5f; --green-press:#0b664d; --green-wash:#d9f2e8; --kraft-wash:#f3e9d8; --kraft-ink:#5b4428 }
  * { box-sizing: border-box }
  body { margin:0; min-height:100svh; display:grid; place-items:center; padding:24px; background:var(--mist); color:var(--ink); font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif }
  main { width:min(100%,440px); background:#fff; border:1px solid var(--rule); border-radius:20px; padding:32px; box-shadow:0 12px 40px rgba(20,42,61,.08) }
  .brand { font-weight:700; letter-spacing:-.01em; color:var(--green); margin:0 0 20px }
  .badge { display:inline-block; background:var(--kraft-wash); color:var(--kraft-ink); font-size:.82rem; font-weight:600; padding:4px 10px; border-radius:999px }
  h1 { font-size:1.05rem; font-weight:600; color:var(--ink-2); margin:16px 0 4px }
  .amount { font-size:2.6rem; line-height:1.1; font-weight:700; letter-spacing:-.03em; margin:0 0 24px }
  .pay { display:block; text-align:center; background:var(--green); color:#fff; text-decoration:none; font-weight:600; padding:14px 18px; border-radius:12px; transition:background .15s }
  .pay:hover { background:var(--green-press) }
  .pay:focus-visible, .more a:focus-visible { outline:3px solid var(--green-wash); outline-offset:2px }
  .more { display:flex; justify-content:space-between; gap:12px; margin:16px 0 0; font-size:.93rem }
  .more a { color:var(--ink-3) }
  .more a:hover { color:var(--ink) }
  .note { margin:24px 0 0; padding-top:16px; border-top:1px solid var(--rule); color:var(--ink-3); font-size:.88rem }
</style>
<main>
  <p class="brand">Shigjetademy</p>
  <span class="badge">Test mode</span>
  <h1>${escapeHtml(payment.invoice.description)}</h1>
  <p class="amount">${escapeHtml(amount)}</p>
  <a class="pay" href="/api/dev/payments/${resolved.paymentId}/complete?outcome=succeeded&${escapeHtml(query)}">Simulate successful payment</a>
  <p class="more"><a href="/api/dev/payments/${resolved.paymentId}/complete?outcome=failed&${escapeHtml(query)}">Simulate a failed payment</a><a href="${escapeHtml(resolved.cancel)}">Cancel</a></p>
  <p class="note">Nothing is charged. This page stands in for the payment provider while you build.</p>
</main></html>`)
})

router.get('/payments/:paymentId/complete', async (req, res) => {
  const resolved = resolve(req, res)
  if (!resolved) return
  const provider = getPaymentProvider()
  const payment = await prisma.payment.findUnique({ where: { id: resolved.paymentId }, select: { id: true, amount_minor: true, currency: true } })
  if (!provider || !payment) return res.status(404).send('Not found')
  const isSuccess = req.query.outcome === 'succeeded'
  const { rawBody, signature } = signSimulatedEvent({
    id: `sim_evt_${randomUUID()}`,
    type: isSuccess ? 'succeeded' : 'failed',
    paymentId: payment.id,
    checkoutId: getSimulatedCheckoutId(payment.id),
    amountMinor: payment.amount_minor,
    currency: payment.currency,
    reason: isSuccess ? undefined : 'The simulated payment was declined.',
  })
  await handlePaymentWebhook({ provider, rawBody, signature })
  return res.redirect(isSuccess ? resolved.success : resolved.cancel)
})

export default router
