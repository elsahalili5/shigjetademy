import { Router } from 'express'
import { ROLES } from '@lib/roles.ts'
import { authMiddleware } from '@shared/middleware/authMiddleware.ts'
import { requireMembership } from '@shared/middleware/membershipMiddleware.ts'
import { roleMiddleware } from '@shared/middleware/roleMiddleware.ts'
import { validateRequestMiddleware } from '@shared/middleware/validateRequest.middleware.ts'
import { OrganizationController } from './organization.controller.ts'
import {
  createOrganizationSchema,
  membershipParamSchema,
  organizationIdParamSchema,
  updateMemberSchema,
  updateOrganizationProfileSchema,
  messageOwnerSchema,
  updateOrganizationSectorSchema,
  updateOrganizationStatusSchema,
} from './organization.schema.ts'

const router = Router()

router.post('/', authMiddleware, validateRequestMiddleware(createOrganizationSchema), OrganizationController.createOrganization)

// Platform admin only: every client organization and the platform's numbers
router.get('/', authMiddleware, roleMiddleware([ROLES.PLATFORM_ADMIN]), OrganizationController.listOrganizations)

router.get('/stats', authMiddleware, roleMiddleware([ROLES.PLATFORM_ADMIN]), OrganizationController.getPlatformStats)

// The messages platform admins sent to school owners; before /:organizationId so it isn't read as an id
router.get('/owner-messages', authMiddleware, roleMiddleware([ROLES.PLATFORM_ADMIN]), OrganizationController.listOwnerMessages)

router.get(
  '/:organizationId',
  authMiddleware,
  roleMiddleware([ROLES.PLATFORM_ADMIN]),
  validateRequestMiddleware(organizationIdParamSchema, 'params'),
  OrganizationController.getOrganization,
)

// The platform admin writes to a school's owner
router.post(
  '/:organizationId/owner-message',
  authMiddleware,
  roleMiddleware([ROLES.PLATFORM_ADMIN]),
  validateRequestMiddleware(organizationIdParamSchema, 'params'),
  validateRequestMiddleware(messageOwnerSchema),
  OrganizationController.messageOwner,
)

router.patch(
  '/:organizationId/status',
  authMiddleware,
  roleMiddleware([ROLES.PLATFORM_ADMIN]),
  validateRequestMiddleware(organizationIdParamSchema, 'params'),
  validateRequestMiddleware(updateOrganizationStatusSchema),
  OrganizationController.updateOrganizationStatus,
)

// Public or private decides whether payments can ever suspend the school, so only the platform admin changes it
router.patch(
  '/:organizationId/sector',
  authMiddleware,
  roleMiddleware([ROLES.PLATFORM_ADMIN]),
  validateRequestMiddleware(organizationIdParamSchema, 'params'),
  validateRequestMiddleware(updateOrganizationSectorSchema),
  OrganizationController.updateOrganizationSector,
)

router.get(
  '/:organizationId/members',
  authMiddleware,
  validateRequestMiddleware(organizationIdParamSchema, 'params'),
  requireMembership(['OWNER']),
  OrganizationController.listMembers,
)

// School admins read the profile; only the owner changes it
router.get(
  '/:organizationId/profile',
  authMiddleware,
  validateRequestMiddleware(organizationIdParamSchema, 'params'),
  requireMembership(['OWNER', 'ADMIN']),
  OrganizationController.getProfile,
)

router.put(
  '/:organizationId/profile',
  authMiddleware,
  validateRequestMiddleware(organizationIdParamSchema, 'params'),
  requireMembership(['OWNER']),
  validateRequestMiddleware(updateOrganizationProfileSchema),
  OrganizationController.updateProfile,
)

router.get(
  '/:organizationId/overview',
  authMiddleware,
  validateRequestMiddleware(organizationIdParamSchema, 'params'),
  requireMembership(['OWNER']),
  OrganizationController.getOverview,
)

router.get(
  '/:organizationId/invitations',
  authMiddleware,
  validateRequestMiddleware(organizationIdParamSchema, 'params'),
  requireMembership(['OWNER']),
  OrganizationController.listPendingInvitations,
)

router.patch(
  '/:organizationId/members/:membershipId',
  authMiddleware,
  validateRequestMiddleware(membershipParamSchema, 'params'),
  requireMembership(['OWNER']),
  validateRequestMiddleware(updateMemberSchema),
  OrganizationController.updateMember,
)

router.delete(
  '/:organizationId/members/:membershipId',
  authMiddleware,
  validateRequestMiddleware(membershipParamSchema, 'params'),
  requireMembership(['OWNER']),
  OrganizationController.removeMember,
)

export default router
