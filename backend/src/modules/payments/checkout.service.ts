// Starts a hosted checkout for one open invoice. The amount and currency come from the invoice on the server, never from the request, and the payment stays PENDING
// until the provider's verified webhook says it was paid.
import type { CheckoutSession } from '@shigjetademy/shared/payments'
import { isPaymentCurrency } from '@shigjetademy/shared/money'
import { HttpError } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import { getPendingSince } from './invoices.service.ts'
import { requireStudentPayments } from './organization-billing.ts'
import { getPaymentProvider } from './provider-registry.ts'

type StartCheckoutParams = {
  organizationId: string
  studentId: string
  invoiceId: string
  /** The login that is paying: the student, or their parent */
  payerUserId: string
  /** Where the browser returns to after paying or backing out, on this site */
  returnPath: string
}

const appUrl = () => (process.env.APP_URL ?? 'http://localhost:5173').replace(/\/$/, '')

export const startCheckout = async ({ organizationId, studentId, invoiceId, payerUserId, returnPath }: StartCheckoutParams): Promise<CheckoutSession> => {
  const provider = getPaymentProvider()
  if (!provider) throw new HttpError(503, 'Online payments aren’t set up yet.')
  await requireStudentPayments({ organizationId })

  const invoice = await prisma.invoice.findFirst({ where: { id: invoiceId, organization_id: organizationId, student_id: studentId }, select: { id: true, description: true, amount_minor: true, currency: true, status: true } })
  if (!invoice) throw new HttpError(404, 'Invoice not found')
  if (invoice.status === 'PAID') throw new HttpError(409, 'This invoice is already paid.')
  if (invoice.status === 'VOID') throw new HttpError(409, 'This invoice was voided.')
  if (!isPaymentCurrency(invoice.currency)) throw new Error(`Unsupported currency ${invoice.currency}`)

  // The same open attempt is handed out again, so a double click never starts two checkouts
  const open = await prisma.payment.findFirst({ where: { invoice_id: invoice.id, status: 'PENDING', provider: provider.name, OR: [{ checkout_url: { not: null } }, { checkout_client_secret: { not: null } }], created_at: { gt: getPendingSince() } }, orderBy: { created_at: 'desc' }, select: { checkout_url: true, checkout_client_secret: true } })
  if (open) return { url: open.checkout_url, client_secret: open.checkout_client_secret }

  const guardian = await prisma.guardian.findFirst({ where: { organization_id: organizationId, user_id: payerUserId, students: { some: { student_id: studentId } } }, select: { id: true } })
  const payment = await prisma.payment.create({
    data: { organization_id: organizationId, invoice_id: invoice.id, student_id: studentId, payer_user_id: payerUserId, guardian_id: guardian?.id ?? null, provider: provider.name, amount_minor: invoice.amount_minor, currency: invoice.currency },
    select: { id: true },
  })
  try {
    const checkout = await provider.createCheckout({
      paymentId: payment.id,
      amountMinor: invoice.amount_minor,
      currency: invoice.currency,
      description: invoice.description,
      successUrl: `${appUrl()}${returnPath}${returnPath.includes('?') ? '&' : '?'}payment=success`,
      cancelUrl: `${appUrl()}${returnPath}${returnPath.includes('?') ? '&' : '?'}payment=cancelled`,
    })
    await prisma.payment.update({ where: { id: payment.id }, data: { provider_checkout_id: checkout.checkoutId, checkout_url: checkout.url, checkout_client_secret: checkout.clientSecret } })
    return { url: checkout.url, client_secret: checkout.clientSecret }
  } catch (error) {
    await prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED', failure_reason: 'The checkout could not be started.' } })
    console.error('Starting a checkout failed', error)
    throw new HttpError(502, 'We couldn’t start the payment. Try again in a moment.')
  }
}
