import { Router } from 'express'
import { MEMBER_ROLES } from '@shigjetademy/shared/auth'
import { authMiddleware } from '@shared/middleware/authMiddleware.ts'
import { requireMembership } from '@shared/middleware/membershipMiddleware.ts'
import { validateRequestMiddleware } from '@shared/middleware/validateRequest.middleware.ts'
import { organizationIdParamSchema } from '@modules/organization/organization.schema.ts'
import { NotificationController } from './notifications.controller.ts'
import { notificationParamSchema } from './notifications.schema.ts'

// Mounted at /api/organizations. Every member of any role reads and marks only their own notifications in the organization of the path.
const router = Router()

const NOTIFICATIONS = '/:organizationId/notifications'

const isMember = requireMembership([...MEMBER_ROLES])
const organizationParam = validateRequestMiddleware(organizationIdParamSchema, 'params')
const notificationParam = validateRequestMiddleware(notificationParamSchema, 'params')

router.get(NOTIFICATIONS, authMiddleware, organizationParam, isMember, NotificationController.list)

router.get(`${NOTIFICATIONS}/unread-count`, authMiddleware, organizationParam, isMember, NotificationController.getUnreadCount)

router.patch(`${NOTIFICATIONS}/read-all`, authMiddleware, organizationParam, isMember, NotificationController.markAllRead)

router.patch(`${NOTIFICATIONS}/:notificationId/read`, authMiddleware, notificationParam, isMember, NotificationController.markRead)

export default router
