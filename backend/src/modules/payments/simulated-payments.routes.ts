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
  return res.status(200).type('html').send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Simulated payment</title>
<body style="font-family:system-ui;max-width:420px;margin:12vh auto;padding:0 20px;line-height:1.5">
<p style="background:#fff3cd;padding:8px 12px;border-radius:8px">Test mode: nothing is charged.</p>
<h1 style="font-size:1.4rem">${escapeHtml(payment.invoice.description)}</h1><p style="font-size:2rem;margin:0">${escapeHtml(amount)}</p>
<p><a href="/api/dev/payments/${resolved.paymentId}/complete?outcome=succeeded&${escapeHtml(query)}" style="display:inline-block;background:#0a7d4f;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none">Simulate successful payment</a></p>
<p><a href="/api/dev/payments/${resolved.paymentId}/complete?outcome=failed&${escapeHtml(query)}">Simulate a failed payment</a> · <a href="${escapeHtml(resolved.cancel)}">Cancel</a></p></body>`)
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
