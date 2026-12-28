import { Router } from 'express'
import { authMiddleware } from '@shared/middleware/authMiddleware.ts'
import { requireMembership } from '@shared/middleware/membershipMiddleware.ts'
import { validateRequestMiddleware } from '@shared/middleware/validateRequest.middleware.ts'
import { organizationIdParamSchema } from '@modules/organization/organization.schema.ts'
import { studentParamSchema } from '@modules/students/students.schema.ts'
import { AssignmentController } from '@modules/assignments/assignments.controller.ts'
import { MaterialController } from '@modules/materials/materials.controller.ts'
import { materialSpaceSchema } from '@modules/materials/materials.schema.ts'
import { GradeController } from '@modules/grades/grades.controller.ts'
import { gradeReportQuerySchema } from '@modules/grades/grades.schema.ts'
import { PaymentController } from '@modules/payments/payments.controller.ts'
import { invoiceParamSchema } from '@modules/payments/payments.controller.ts'
import { TestController } from '@modules/tests/tests.controller.ts'
import { actAsLinkedChild } from './act-as-linked-child.ts'
import { MyChildrenController } from './my-children.controller.ts'
import { childAssignmentParamSchema, childMaterialParamSchema, childSubmissionParamSchema } from './my-children.schema.ts'

// Mounted at /api/organizations. Only the organization's guardians read it, and only about their own linked children.
// Notes about a child come from the parent-notes module. Later modules add /me/children/:studentId/<module> routes here, behind requireMembership(['GUARDIAN']) and findLinkedChild.
const router = Router()

const CHILDREN = '/:organizationId/me/children'
const CHILD = `${CHILDREN}/:studentId`
const NOTES = '/:organizationId/me/notes'
// Written out in full so the route's params are typed from the path
const CHILD_ASSIGNMENT = '/:organizationId/me/children/:studentId/assignments/:assignmentId'
const CHILD_MATERIAL = '/:organizationId/me/children/:studentId/materials/:materialId'

const isGuardian = requireMembership(['GUARDIAN'])

router.get(CHILDREN, authMiddleware, validateRequestMiddleware(organizationIdParamSchema, 'params'), isGuardian, MyChildrenController.listMyChildren)

router.get(CHILD, authMiddleware, validateRequestMiddleware(studentParamSchema, 'params'), isGuardian, MyChildrenController.getMyChild)

router.get(NOTES, authMiddleware, validateRequestMiddleware(organizationIdParamSchema, 'params'), isGuardian, MyChildrenController.listMyNotes)

router.get(`${CHILD}/notes`, authMiddleware, validateRequestMiddleware(studentParamSchema, 'params'), isGuardian, MyChildrenController.listMyChildNotes)

// The child's own marks from the grades module
router.get(`${CHILD}/grades`, authMiddleware, validateRequestMiddleware(studentParamSchema, 'params'), isGuardian, MyChildrenController.listMyChildGrades)

// A child's learning: the learning modules' own handlers, reading as the linked child (a student, with or without a login), kept behind the same gate as everything else
const asChild = [authMiddleware, isGuardian] as const
const childParam = validateRequestMiddleware(studentParamSchema, 'params')

router.get(`${CHILD}/assignments`, ...asChild, childParam, actAsLinkedChild, AssignmentController.listMine)

router.get(`${CHILD_ASSIGNMENT}/download`, ...asChild, validateRequestMiddleware(childAssignmentParamSchema, 'params'), actAsLinkedChild, AssignmentController.download)

// Multipart: the parent's text and an optional file, handed in for the child and replacing their hand-in until it is marked
router.put(`${CHILD_ASSIGNMENT}/submission`, ...asChild, validateRequestMiddleware(childAssignmentParamSchema, 'params'), actAsLinkedChild, AssignmentController.handIn)

router.get(
  '/:organizationId/me/children/:studentId/assignments/:assignmentId/submissions/:submissionId/download',
  ...asChild,
  validateRequestMiddleware(childSubmissionParamSchema, 'params'),
  actAsLinkedChild,
  AssignmentController.downloadHandIn,
)

router.get(`${CHILD}/tests`, ...asChild, childParam, actAsLinkedChild, TestController.listMine)

router.get(`${CHILD}/materials/spaces`, ...asChild, childParam, actAsLinkedChild, MaterialController.listSpaces)

router.get(`${CHILD}/materials`, ...asChild, childParam, validateRequestMiddleware(materialSpaceSchema, 'query'), actAsLinkedChild, MaterialController.list)

router.get(`${CHILD_MATERIAL}/download`, ...asChild, validateRequestMiddleware(childMaterialParamSchema, 'params'), actAsLinkedChild, MaterialController.download)

// A child's invoices: the parent reads them and pays, on behalf of the child, with their own login
router.get(`${CHILD}/invoices`, ...asChild, childParam, actAsLinkedChild, PaymentController.listChildInvoices)

router.get(`${CHILD}/credit`, ...asChild, childParam, actAsLinkedChild, PaymentController.getChildCredit)

router.get(`${CHILD}/access`, ...asChild, childParam, actAsLinkedChild, PaymentController.getChildAccess)

// A child's report card for a term
router.get(`${CHILD}/report-card`, ...asChild, childParam, validateRequestMiddleware(gradeReportQuerySchema, 'query'), actAsLinkedChild, GradeController.getChildReportCard)

router.get(`${CHILD}/certificates`, ...asChild, childParam, actAsLinkedChild, GradeController.listChildCertificates)

router.post('/:organizationId/me/children/:studentId/invoices/:invoiceId/checkout', ...asChild, validateRequestMiddleware(invoiceParamSchema.extend(studentParamSchema.shape), 'params'), actAsLinkedChild, PaymentController.checkoutChild)

export default router
