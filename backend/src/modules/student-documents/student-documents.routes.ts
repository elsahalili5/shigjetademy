import { Router } from 'express'
import { z } from 'zod'
import { studentDocumentDetailsSchema } from '@shigjetademy/shared/student-documents'
import { authMiddleware } from '@shared/middleware/authMiddleware.ts'
import { requireMembership } from '@shared/middleware/membershipMiddleware.ts'
import { requirePermission } from '@shared/middleware/permissionMiddleware.ts'
import { validateRequestMiddleware } from '@shared/middleware/validateRequest.middleware.ts'
import { actAsLinkedChild } from '@modules/my-children/act-as-linked-child.ts'
import { organizationIdParamSchema } from '@modules/organization/organization.schema.ts'
import { studentParamSchema } from '@modules/students/students.schema.ts'
import { StudentDocumentController } from './student-documents.controller.ts'

// Mounted at /api/organizations. Staff with MANAGE_STUDENTS manage any student's documents; a student reads and adds their own; a guardian reads and
// adds a linked child's. Lecturers never reach documents. An upload is multipart, so its fields are checked after the file is read.
const router = Router()

const documentIdSchema = z.object({ documentId: z.uuid('Invalid document id') })

const studentParam = validateRequestMiddleware(studentParamSchema, 'params')
const studentDocumentParam = validateRequestMiddleware(studentParamSchema.extend(documentIdSchema.shape), 'params')
const ownParam = validateRequestMiddleware(organizationIdParamSchema, 'params')
const ownDocumentParam = validateRequestMiddleware(organizationIdParamSchema.extend(documentIdSchema.shape), 'params')

// Staff
const STAFF = '/:organizationId/students/:studentId/documents'
const canManage = requirePermission('MANAGE_STUDENTS')
const staff = StudentDocumentController.staff
router.get(STAFF, authMiddleware, studentParam, canManage, staff.list)
router.post(STAFF, authMiddleware, studentParam, canManage, staff.upload)
router.put(`${STAFF}/:documentId`, authMiddleware, studentDocumentParam, canManage, validateRequestMiddleware(studentDocumentDetailsSchema), staff.update)
router.delete(`${STAFF}/:documentId`, authMiddleware, studentDocumentParam, canManage, staff.remove)
router.get(`${STAFF}/:documentId/download`, authMiddleware, studentDocumentParam, canManage, staff.download)

// The student's own
const OWN = '/:organizationId/me/documents'
const isStudent = requireMembership(['STUDENT'])
const own = StudentDocumentController.own
router.get(OWN, authMiddleware, ownParam, isStudent, own.list)
router.post(OWN, authMiddleware, ownParam, isStudent, own.upload)
router.get(`${OWN}/:documentId/download`, authMiddleware, ownDocumentParam, isStudent, own.download)

// A guardian's linked child's
const CHILD = '/:organizationId/me/children/:studentId/documents'
const asChild = [authMiddleware, requireMembership(['GUARDIAN'])] as const
const child = StudentDocumentController.child
router.get(CHILD, ...asChild, studentParam, actAsLinkedChild, child.list)
router.post(CHILD, ...asChild, studentParam, actAsLinkedChild, child.upload)
router.get(`${CHILD}/:documentId/download`, ...asChild, studentDocumentParam, actAsLinkedChild, child.download)

export default router
