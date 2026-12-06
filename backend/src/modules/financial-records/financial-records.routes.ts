import { Router } from 'express'
import type { Response } from 'express'
import { z } from 'zod'
import { expenseSchema, recordsRangeSchema } from '@shigjetademy/shared/financial-records'
import type { ExpenseInput, RecordsRange } from '@shigjetademy/shared/financial-records'
import { sendError } from '@lib/httpError.ts'
import type { AuthRequest, TypedRequest } from '@lib/types.ts'
import { authMiddleware } from '@shared/middleware/authMiddleware.ts'
import { requirePermission } from '@shared/middleware/permissionMiddleware.ts'
import { validateRequestMiddleware } from '@shared/middleware/validateRequest.middleware.ts'
import { organizationIdParamSchema } from '@modules/organization/organization.schema.ts'
import type { OrganizationIdParam } from '@modules/organization/organization.types.ts'
import { addExpense, getFinancialRecords, updateExpense, voidExpense } from './financial-records.service.ts'
import { toRecordsCsv } from './records-csv.ts'

// Mounted at /api/organizations. The organization's own money, for staff with MANAGE_PAYMENTS and the owner.
const router = Router()

const expenseParamSchema = z.object({ organizationId: z.uuid('Invalid organization id'), expenseId: z.uuid('Invalid expense id') })

type ExpenseParam = z.infer<typeof expenseParamSchema>

const BASE = '/:organizationId/financial-records'

const canManage = requirePermission('MANAGE_PAYMENTS')

const organizationParam = validateRequestMiddleware(organizationIdParamSchema, 'params')

const expenseParam = validateRequestMiddleware(expenseParamSchema, 'params')

const range = validateRequestMiddleware(recordsRangeSchema, 'query')

type RangeRequest = AuthRequest & TypedRequest<unknown, OrganizationIdParam, RecordsRange>

type ExpenseBodyRequest = AuthRequest & TypedRequest<ExpenseInput, OrganizationIdParam>

type ExpenseUpdateRequest = AuthRequest & TypedRequest<ExpenseInput, ExpenseParam>

type ExpenseActionRequest = AuthRequest & TypedRequest<unknown, ExpenseParam>

router.get(BASE, authMiddleware, organizationParam, canManage, range, async (req: RangeRequest, res: Response) => {
  try {
    return res.status(200).json({ data: await getFinancialRecords({ organizationId: req.params.organizationId, from: req.query.from, to: req.query.to }) })
  } catch (error) {
    return sendError({ res, error, fallback: 'Failed to fetch the financial records' })
  }
})

router.get(`${BASE}/export`, authMiddleware, organizationParam, canManage, range, async (req: RangeRequest, res: Response) => {
  try {
    const records = await getFinancialRecords({ organizationId: req.params.organizationId, from: req.query.from, to: req.query.to })
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="financial-records-${req.query.from}-to-${req.query.to}.csv"`)
    return res.status(200).send(toRecordsCsv(records.entries))
  } catch (error) {
    return sendError({ res, error, fallback: 'Failed to export the financial records' })
  }
})

router.post(`${BASE}/expenses`, authMiddleware, organizationParam, canManage, validateRequestMiddleware(expenseSchema, 'body'), async (req: ExpenseBodyRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' })
    return res.status(201).json({ data: await addExpense({ organizationId: req.params.organizationId, userId: req.user.id, input: req.body }) })
  } catch (error) {
    return sendError({ res, error, fallback: 'Failed to save the expense' })
  }
})

router.put(`${BASE}/expenses/:expenseId`, authMiddleware, expenseParam, canManage, validateRequestMiddleware(expenseSchema, 'body'), async (req: ExpenseUpdateRequest, res: Response) => {
  try {
    return res.status(200).json({ data: await updateExpense({ ...req.params, input: req.body }) })
  } catch (error) {
    return sendError({ res, error, fallback: 'Failed to save the expense' })
  }
})

router.post(`${BASE}/expenses/:expenseId/void`, authMiddleware, expenseParam, canManage, async (req: ExpenseActionRequest, res: Response) => {
  try {
    return res.status(200).json({ data: await voidExpense(req.params) })
  } catch (error) {
    return sendError({ res, error, fallback: 'Failed to void the expense' })
  }
})

export default router
