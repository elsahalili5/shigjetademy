// Starts a hosted checkout for one open invoice. The amount and currency come from the invoice on the server, never from the request, and the payment stays PENDING
// until the provider's verified webhook says it was paid.
import type { CheckoutSession } from '@shigjetademy/shared/payments'
import { isPaymentCurrency } from '@shigjetademy/shared/money'
import { HttpError } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import { getPendingSince } from './invoices.service.ts'
import { requireStudentPayments } from './organization-billing.ts'
import { lockInvoice } from './student-credit.ts'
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

  const guardian = await prisma.guardian.findFirst({ where: { organization_id: organizationId, user_id: payerUserId, students: { some: { student_id: studentId } } }, select: { id: true } })
  // Read under the invoice's lock and recorded as pending in the same step, so credit paying the invoice at the same moment either comes first and lowers
  // what is charged, or waits and leaves an invoice with a checkout running alone
  const started = await prisma.$transaction(async (tx) => {
    const found = await tx.invoice.findFirst({ where: { id: invoiceId, organization_id: organizationId, student_id: studentId }, select: { id: true } })
    if (!found) throw new HttpError(404, 'Invoice not found')
    await lockInvoice(tx, found.id)
    const invoice = await tx.invoice.findUniqueOrThrow({ where: { id: found.id }, select: { id: true, description: true, amount_minor: true, credit_minor: true, currency: true, status: true } })
    if (invoice.status === 'PAID') throw new HttpError(409, 'This invoice is already paid.')
    if (invoice.status === 'VOID') throw new HttpError(409, 'This invoice was voided.')
    if (!isPaymentCurrency(invoice.currency)) throw new Error(`Unsupported currency ${invoice.currency}`)
    // The same open attempt is handed out again, so a double click never starts two checkouts
    const open = await tx.payment.findFirst({ where: { invoice_id: invoice.id, status: 'PENDING', provider: provider.name, OR: [{ checkout_url: { not: null } }, { checkout_client_secret: { not: null } }], created_at: { gt: getPendingSince() } }, orderBy: { created_at: 'desc' }, select: { checkout_url: true, checkout_client_secret: true } })
    if (open) return { kind: 'REUSED' as const, session: { url: open.checkout_url, client_secret: open.checkout_client_secret } }
    // The part paid with the student's credit isn't charged again
    const dueMinor = invoice.amount_minor - invoice.credit_minor
    const payment = await tx.payment.create({
      data: { organization_id: organizationId, invoice_id: invoice.id, student_id: studentId, payer_user_id: payerUserId, guardian_id: guardian?.id ?? null, provider: provider.name, amount_minor: dueMinor, currency: invoice.currency },
      select: { id: true },
    })
    return { kind: 'NEW' as const, payment, invoice: { description: invoice.description, currency: invoice.currency }, dueMinor }
  })
  if (started.kind === 'REUSED') return started.session
  const { payment, invoice, dueMinor } = started
  try {
    const checkout = await provider.createCheckout({
      paymentId: payment.id,
      amountMinor: dueMinor,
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
