import type { Request, Response } from 'express'
import { z } from 'zod'
import { MAX_AMOUNT_MINOR } from '@shigjetademy/shared/money'
import { INVOICE_STATUSES, TRANSACTIONS_PAGE_SIZE } from '@shigjetademy/shared/payments'
import { HttpError, sendError } from '@lib/httpError.ts'
import type { AuthRequest, TypedRequest } from '@lib/types.ts'
import { prisma } from '@lib/prisma.ts'
import type { OrganizationIdParam } from '@modules/organization/organization.types.ts'
import { startCheckout } from './checkout.service.ts'
import { getOrganizationSummary, getPlatformSummary, listTransactions } from './earnings.service.ts'
import { listInvoices, voidInvoice } from './invoices.service.ts'
import { refundCredit, refundInvoice } from './refunds.service.ts'
import { getCreditBalances, listStudentsWithCredit } from './student-credit.ts'
import { handlePaymentWebhook } from './payment-webhook.service.ts'
import { getPaymentProvider } from './provider-registry.ts'
import { getOwnStudentAccess, listOverdueStudents, syncStudentAccess } from './student-access.service.ts'

export const listInvoicesQuerySchema = z.object({
  status: z.enum(INVOICE_STATUSES).optional(),
  student_id: z.uuid().optional(),
})

export const transactionsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(TRANSACTIONS_PAGE_SIZE),
  before: z.iso.datetime().optional(),
})

type TransactionsQuery = z.infer<typeof transactionsQuerySchema>

export const invoiceParamSchema = z.object({ organizationId: z.uuid('Invalid organization id'), invoiceId: z.uuid('Invalid invoice id') })

export const refundBodySchema = z.object({
  amount_minor: z.number().int().min(1).max(MAX_AMOUNT_MINOR).optional(),
  reason: z.string().trim().max(500).optional(),
})
  // Asking for a refund with no body refunds everything that is left
  .default({})

type InvoiceParam = z.infer<typeof invoiceParamSchema>

export const studentCreditParamSchema = z.object({ organizationId: z.uuid('Invalid organization id'), studentId: z.uuid('Invalid student id') })

export const creditRefundBodySchema = z.object({ amount_minor: z.number().int().min(1).max(MAX_AMOUNT_MINOR).optional() }).default({})

type CreditRefundRequest = AuthRequest & TypedRequest<z.infer<typeof creditRefundBodySchema>, z.infer<typeof studentCreditParamSchema>>

type ListRequest = AuthRequest & TypedRequest<unknown, OrganizationIdParam, z.infer<typeof listInvoicesQuerySchema>>

type RefundRequest = AuthRequest & TypedRequest<z.infer<typeof refundBodySchema>, InvoiceParam>

type TransactionsRequest = AuthRequest & TypedRequest<unknown, OrganizationIdParam, TransactionsQuery>

type InvoiceRequest = AuthRequest & TypedRequest<unknown, InvoiceParam>

/** The signed-in student's own record in the organization; a login with none has no invoices to read or pay */
const findOwnStudentId = async ({ organizationId, userId }: { organizationId: string; userId: string }) => {
  const student = await prisma.student.findFirst({ where: { organization_id: organizationId, user_id: userId, status: 'ACTIVE' }, select: { id: true } })
  return student?.id ?? null
}

export const PaymentController = {
  // For the school's staff with MANAGE_PAYMENTS: every invoice of the organization
  listInvoices: async (req: ListRequest, res: Response) => {
    try {
      const invoices = await listInvoices({ organizationId: req.params.organizationId, studentId: req.query.student_id, status: req.query.status })
      return res.status(200).json({ data: invoices })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch invoices' })
    }
  },

  voidInvoice: async (req: InvoiceRequest, res: Response) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Unauthorized' })
      const invoice = await voidInvoice({ ...req.params, actorId: req.user.id })
      return res.status(200).json({ data: invoice })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to void the invoice' })
    }
  },

  // Gives money back for a paid invoice: all of what is left by default, or the amount asked for
  refundInvoice: async (req: RefundRequest, res: Response) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Unauthorized' })
      const refund = await refundInvoice({ ...req.params, requestedByUserId: req.user.id, amountMinor: req.body.amount_minor, reason: req.body.reason })
      return res.status(201).json({ data: refund })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to refund the payment' })
    }
  },

  // The institution's money: what was collected, the platform's fee, and what it is owed
  organizationSummary: async (req: AuthRequest & TypedRequest<unknown, OrganizationIdParam>, res: Response) => {
    try {
      return res.status(200).json({ data: await getOrganizationSummary({ organizationId: req.params.organizationId }) })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the payment totals' })
    }
  },

  organizationTransactions: async (req: TransactionsRequest, res: Response) => {
    try {
      const transactions = await listTransactions({ organizationId: req.params.organizationId, limit: req.query.limit, before: req.query.before ? new Date(req.query.before) : undefined })
      return res.status(200).json({ data: transactions })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the transactions' })
    }
  },

  // For platform admins: every institution's money
  platformSummary: async (_req: AuthRequest, res: Response) => {
    try {
      return res.status(200).json({ data: await getPlatformSummary() })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the payment totals' })
    }
  },

  platformTransactions: async (req: AuthRequest & TypedRequest<unknown, unknown, TransactionsQuery>, res: Response) => {
    try {
      const transactions = await listTransactions({ limit: req.query.limit, before: req.query.before ? new Date(req.query.before) : undefined })
      return res.status(200).json({ data: transactions })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the transactions' })
    }
  },

  // For staff with MANAGE_PAYMENTS: students with an overdue invoice, in their grace period or suspended
  listOverdueStudents: async (req: AuthRequest & TypedRequest<unknown, OrganizationIdParam>, res: Response) => {
    try {
      return res.status(200).json({ data: await listOverdueStudents({ organizationId: req.params.organizationId }) })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the overdue students' })
    }
  },

  // A student reads whether their access is suspended and what they owe; reachable while suspended
  getMyAccess: async (req: AuthRequest & TypedRequest<unknown, OrganizationIdParam>, res: Response) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Unauthorized' })
      return res.status(200).json({ data: await getOwnStudentAccess({ organizationId: req.params.organizationId, userId: req.user.id }) })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch your access' })
    }
  },

  // A parent reads their linked child's access and balance; the child was confirmed linked by the route's gate
  getChildAccess: async (req: AuthRequest & TypedRequest<unknown, OrganizationIdParam>, res: Response) => {
    try {
      if (!req.childStudentId) return res.status(401).json({ error: 'Unauthorized' })
      const access = await syncStudentAccess({ organizationId: req.params.organizationId, studentId: req.childStudentId })
      if (!access) throw new HttpError(404, 'Student not found')
      return res.status(200).json({ data: access })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the access' })
    }
  },

  // For staff with MANAGE_PAYMENTS: students with credit left from a move to another course
  listStudentsWithCredit: async (req: AuthRequest & TypedRequest<unknown, OrganizationIdParam>, res: Response) => {
    try {
      return res.status(200).json({ data: await listStudentsWithCredit({ db: prisma, organizationId: req.params.organizationId }) })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the students with credit' })
    }
  },

  refundCredit: async (req: CreditRefundRequest, res: Response) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Unauthorized' })
      const result = await refundCredit({ ...req.params, requestedByUserId: req.user.id, amountMinor: req.body.amount_minor })
      return res.status(201).json({ data: result })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to refund the credit' })
    }
  },

  // A student reads their own credit
  getMyCredit: async (req: AuthRequest & TypedRequest<unknown, OrganizationIdParam>, res: Response) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Unauthorized' })
      const studentId = await findOwnStudentId({ organizationId: req.params.organizationId, userId: req.user.id })
      return res.status(200).json({ data: studentId ? await getCreditBalances({ db: prisma, studentId }) : [] })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch your credit' })
    }
  },

  // A parent reads their linked child's credit; the child was confirmed linked by the route's gate
  getChildCredit: async (req: AuthRequest & TypedRequest<unknown, OrganizationIdParam>, res: Response) => {
    try {
      if (!req.childStudentId) return res.status(401).json({ error: 'Unauthorized' })
      return res.status(200).json({ data: await getCreditBalances({ db: prisma, studentId: req.childStudentId }) })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the credit' })
    }
  },

  // A student reads their own invoices
  listMyInvoices: async (req: AuthRequest & TypedRequest<unknown, OrganizationIdParam>, res: Response) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Unauthorized' })
      const studentId = await findOwnStudentId({ organizationId: req.params.organizationId, userId: req.user.id })
      const invoices = studentId ? await listInvoices({ organizationId: req.params.organizationId, studentId }) : []
      return res.status(200).json({ data: invoices })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch your invoices' })
    }
  },

  checkoutMine: async (req: InvoiceRequest, res: Response) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Unauthorized' })
      const studentId = await findOwnStudentId({ organizationId: req.params.organizationId, userId: req.user.id })
      if (!studentId) throw new HttpError(403, 'Your school hasn’t linked a student record to your login yet.')
      const session = await startCheckout({ ...req.params, studentId, payerUserId: req.user.id, returnPath: '/dashboard/my-payments' })
      return res.status(200).json({ data: session })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to start the payment' })
    }
  },

  // A parent reads their linked child's invoices; the child was confirmed linked by the route's gate
  listChildInvoices: async (req: AuthRequest & TypedRequest<unknown, OrganizationIdParam>, res: Response) => {
    try {
      if (!req.childStudentId) return res.status(401).json({ error: 'Unauthorized' })
      const invoices = await listInvoices({ organizationId: req.params.organizationId, studentId: req.childStudentId })
      return res.status(200).json({ data: invoices })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the invoices' })
    }
  },

  // A parent pays for their child; the payer recorded is the parent's own login
  checkoutChild: async (req: AuthRequest & TypedRequest<unknown, InvoiceParam & { studentId: string }>, res: Response) => {
    try {
      if (!req.user || !req.childStudentId) return res.status(401).json({ error: 'Unauthorized' })
      const session = await startCheckout({ organizationId: req.params.organizationId, invoiceId: req.params.invoiceId, studentId: req.childStudentId, payerUserId: req.user.id, returnPath: `/dashboard/my-children/${req.childStudentId}?tab=payments` })
      return res.status(200).json({ data: session })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to start the payment' })
    }
  },

  // The provider calls this, not a person: it is trusted only by its signature, over the raw body
  receiveWebhook: async (req: Request, res: Response) => {
    try {
      const provider = getPaymentProvider()
      if (!provider) throw new HttpError(503, 'Online payments aren’t set up yet.')
      const signature = req.header('stripe-signature')
      const outcome = await handlePaymentWebhook({ provider, rawBody: Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0), signature })
      return res.status(200).json({ received: true, outcome })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to process the webhook' })
    }
  },
}
