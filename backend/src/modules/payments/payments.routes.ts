import { Router } from 'express'
import { authMiddleware } from '@shared/middleware/authMiddleware.ts'
import { requireMembership } from '@shared/middleware/membershipMiddleware.ts'
import { requirePermission } from '@shared/middleware/permissionMiddleware.ts'
import { validateRequestMiddleware } from '@shared/middleware/validateRequest.middleware.ts'
import { organizationIdParamSchema } from '@modules/organization/organization.schema.ts'
import { PaymentController, invoiceParamSchema, listInvoicesQuerySchema, refundBodySchema } from './payments.controller.ts'

// Mounted at /api/organizations. Staff with MANAGE_PAYMENTS read the organization's invoices and void unpaid ones; a student reads and pays their own.
// A parent's routes for a child live with the other child routes. Paying never marks an invoice paid: only the provider's signed webhook does.
const router = Router()

const INVOICES = '/:organizationId/invoices'

const canManage = requirePermission('MANAGE_PAYMENTS')

const organizationParam = validateRequestMiddleware(organizationIdParamSchema, 'params')

const invoiceParam = validateRequestMiddleware(invoiceParamSchema, 'params')

router.get(INVOICES, authMiddleware, organizationParam, canManage, validateRequestMiddleware(listInvoicesQuerySchema, 'query'), PaymentController.listInvoices)

router.post(`${INVOICES}/:invoiceId/void`, authMiddleware, invoiceParam, canManage, PaymentController.voidInvoice)

router.post(`${INVOICES}/:invoiceId/refund`, authMiddleware, invoiceParam, canManage, validateRequestMiddleware(refundBodySchema, 'body'), PaymentController.refundInvoice)

router.get('/:organizationId/me/invoices', authMiddleware, organizationParam, requireMembership(['STUDENT']), PaymentController.listMyInvoices)

router.post('/:organizationId/me/invoices/:invoiceId/checkout', authMiddleware, invoiceParam, requireMembership(['STUDENT']), PaymentController.checkoutMine)

export default router
