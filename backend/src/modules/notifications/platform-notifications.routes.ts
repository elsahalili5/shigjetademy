import { Router } from 'express'
import { ROLES } from '@lib/roles.ts'
import { authMiddleware } from '@shared/middleware/authMiddleware.ts'
import { roleMiddleware } from '@shared/middleware/roleMiddleware.ts'
import { validateRequestMiddleware } from '@shared/middleware/validateRequest.middleware.ts'
import { PlatformNotificationController } from './platform-notifications.controller.ts'
import { platformNotificationParamSchema } from './platform-notifications.schema.ts'

// Mounted at /api/platform/notifications. Platform admin only; each one reads and marks only their own notifications.
const router = Router()

const isPlatformAdmin = roleMiddleware([ROLES.PLATFORM_ADMIN])
const notificationParam = validateRequestMiddleware(platformNotificationParamSchema, 'params')

router.get('/', authMiddleware, isPlatformAdmin, PlatformNotificationController.list)

router.get('/unread-count', authMiddleware, isPlatformAdmin, PlatformNotificationController.getUnreadCount)

router.patch('/read-all', authMiddleware, isPlatformAdmin, PlatformNotificationController.markAllRead)

router.patch('/:notificationId/read', authMiddleware, isPlatformAdmin, notificationParam, PlatformNotificationController.markRead)

export default router
