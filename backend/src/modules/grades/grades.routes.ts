import { Router } from 'express'
import { hasOrganizationPermission } from '@shigjetademy/shared/auth'
import { authMiddleware } from '@shared/middleware/authMiddleware.ts'
import { requireMembership, requireOrganizationAccess } from '@shared/middleware/membershipMiddleware.ts'
import { validateRequestMiddleware } from '@shared/middleware/validateRequest.middleware.ts'
import { organizationIdParamSchema } from '@modules/organization/organization.schema.ts'
import { GradeController } from './grades.controller.ts'
import { certificateParamSchema, gradeGroupParamSchema, gradeGroupQuerySchema, gradeReportQuerySchema, gradeStudentParamSchema } from './grades.schema.ts'

// Mounted at /api/organizations. Read-only: the owner, admins with MANAGE_GRADES and lecturers read gradebooks, and students their own grades.
// Guardians read a linked child's grades through my-children; other admins don't. Which groups a person reaches is decided by the service.
const router = Router()

const GRADES = '/:organizationId/grades'

const usesGrades = requireOrganizationAccess({
  isAllowed: (membership) => membership.role === 'LECTURER' || membership.role === 'STUDENT' || hasOrganizationPermission({ membership, permission: 'MANAGE_GRADES' }),
})
const organizationParam = validateRequestMiddleware(organizationIdParamSchema, 'params')
const reportQuery = validateRequestMiddleware(gradeReportQuerySchema, 'query')

router.get(`${GRADES}/groups`, authMiddleware, organizationParam, usesGrades, GradeController.listGroups)

// A student's own results across all their groups
router.get(`${GRADES}/mine`, authMiddleware, organizationParam, usesGrades, GradeController.listMine)

// Reports for one term: how each group did
router.get(`${GRADES}/overview`, authMiddleware, organizationParam, usesGrades, reportQuery, GradeController.getOverview)

// How each of one group's students did
router.get(`${GRADES}/overview/groups/:groupId`, authMiddleware, validateRequestMiddleware(gradeGroupParamSchema, 'params'), usesGrades, reportQuery, GradeController.getGroupReport)

// One student's report card: their work and average in each group
router.get(`${GRADES}/students/:studentId/report`, authMiddleware, validateRequestMiddleware(gradeStudentParamSchema, 'params'), usesGrades, reportQuery, GradeController.getStudentReport)

// A student's report card for a term: staff and lecturers for a student they report on, and the student for their own
router.get(`${GRADES}/students/:studentId/report-card`, authMiddleware, validateRequestMiddleware(gradeStudentParamSchema, 'params'), usesGrades, reportQuery, GradeController.getReportCard)

// The student's groups and whether each certificate was issued, for the student's page
router.get(`${GRADES}/students/:studentId/certificates`, authMiddleware, validateRequestMiddleware(gradeStudentParamSchema, 'params'), usesGrades, GradeController.listCertificateStatuses)

// A certificate of completion for one of the student's groups: the same staff and lecturers as the report card
router.get(`${GRADES}/students/:studentId/certificates/:groupId`, authMiddleware, validateRequestMiddleware(certificateParamSchema, 'params'), usesGrades, GradeController.getCertificate)

// Issuing is the school's: lecturers and staff with MANAGE_GRADES, for a student and group they report on (checked by the service)
const issuesCertificates = requireOrganizationAccess({
  isAllowed: (membership) => membership.role === 'LECTURER' || hasOrganizationPermission({ membership, permission: 'MANAGE_GRADES' }),
})

router.post(`${GRADES}/students/:studentId/certificates/:groupId/issue`, authMiddleware, validateRequestMiddleware(certificateParamSchema, 'params'), issuesCertificates, GradeController.issueCertificate)

router.get('/:organizationId/me/certificates', authMiddleware, organizationParam, requireMembership(['STUDENT']), GradeController.listMyCertificates)

router.get('/:organizationId/me/report-card', authMiddleware, organizationParam, requireMembership(['STUDENT']), reportQuery, GradeController.getMyReportCard)

// One group's students by assignments with points and tests
router.get(GRADES, authMiddleware, organizationParam, usesGrades, validateRequestMiddleware(gradeGroupQuerySchema, 'query'), GradeController.getGradebook)

export default router
