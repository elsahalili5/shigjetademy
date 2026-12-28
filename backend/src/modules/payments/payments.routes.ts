import { Router } from 'express'
import { authMiddleware } from '@shared/middleware/authMiddleware.ts'
import { ROLES } from '@lib/roles.ts'
import { roleMiddleware } from '@shared/middleware/roleMiddleware.ts'
import { requireMembershipWhileAccessSuspended } from '@shared/middleware/membershipMiddleware.ts'
import { requirePermission } from '@shared/middleware/permissionMiddleware.ts'
import { validateRequestMiddleware } from '@shared/middleware/validateRequest.middleware.ts'
import { organizationIdParamSchema } from '@modules/organization/organization.schema.ts'
import { PaymentController, creditRefundBodySchema, invoiceParamSchema, listInvoicesQuerySchema, refundBodySchema, studentCreditParamSchema, transactionsQuerySchema } from './payments.controller.ts'

// Mounted at /api/organizations. Staff with MANAGE_PAYMENTS read the organization's invoices and void unpaid ones; a student reads and pays their own.
// A parent's routes for a child live with the other child routes. Paying never marks an invoice paid: only the provider's signed webhook does.
// A student's own payment routes stay open while their access is suspended for an overdue invoice, so they can see what they owe and pay it.
const router = Router()

const INVOICES = '/:organizationId/invoices'

const canManage = requirePermission('MANAGE_PAYMENTS')

const organizationParam = validateRequestMiddleware(organizationIdParamSchema, 'params')

const invoiceParam = validateRequestMiddleware(invoiceParamSchema, 'params')

router.get(INVOICES, authMiddleware, organizationParam, canManage, validateRequestMiddleware(listInvoicesQuerySchema, 'query'), PaymentController.listInvoices)

router.post(`${INVOICES}/:invoiceId/void`, authMiddleware, invoiceParam, canManage, PaymentController.voidInvoice)

router.post(`${INVOICES}/:invoiceId/refund`, authMiddleware, invoiceParam, canManage, validateRequestMiddleware(refundBodySchema, 'body'), PaymentController.refundInvoice)

router.get('/:organizationId/payments/credits', authMiddleware, organizationParam, canManage, PaymentController.listStudentsWithCredit)

router.post('/:organizationId/students/:studentId/credit/refund', authMiddleware, validateRequestMiddleware(studentCreditParamSchema, 'params'), canManage, validateRequestMiddleware(creditRefundBodySchema, 'body'), PaymentController.refundCredit)

const isStudent = requireMembershipWhileAccessSuspended(['STUDENT'])

router.get('/:organizationId/me/credit', authMiddleware, organizationParam, isStudent, PaymentController.getMyCredit)

router.get('/:organizationId/me/invoices', authMiddleware, organizationParam, isStudent, PaymentController.listMyInvoices)

router.post('/:organizationId/me/invoices/:invoiceId/checkout', authMiddleware, invoiceParam, isStudent, PaymentController.checkoutMine)

router.get('/:organizationId/me/access', authMiddleware, organizationParam, isStudent, PaymentController.getMyAccess)

router.get('/:organizationId/payments/overdue-students', authMiddleware, organizationParam, canManage, PaymentController.listOverdueStudents)

router.get('/:organizationId/payments/summary', authMiddleware, organizationParam, canManage, PaymentController.organizationSummary)

router.get('/:organizationId/payments/transactions', authMiddleware, organizationParam, canManage, validateRequestMiddleware(transactionsQuerySchema, 'query'), PaymentController.organizationTransactions)

// The platform's own books, for platform admins only; mounted at /api/platform
export const platformPaymentRoutes = Router()

platformPaymentRoutes.get('/payments/summary', authMiddleware, roleMiddleware([ROLES.PLATFORM_ADMIN]), PaymentController.platformSummary)

platformPaymentRoutes.get('/payments/transactions', authMiddleware, roleMiddleware([ROLES.PLATFORM_ADMIN]), validateRequestMiddleware(transactionsQuerySchema, 'query'), PaymentController.platformTransactions)

export default router
