import { Router } from 'express'
import { z } from 'zod'
import { authMiddleware } from '@shared/middleware/authMiddleware.ts'
import { requireMembership } from '@shared/middleware/membershipMiddleware.ts'
import { validateRequestMiddleware } from '@shared/middleware/validateRequest.middleware.ts'
import { organizationIdParamSchema } from '@modules/organization/organization.schema.ts'
import { CalendarFeedController } from './calendar-feed.controller.ts'

const LINK = '/:organizationId/me/calendar-feed'

// Mounted at /api/organizations. Students and lecturers manage their own calendar link.
const router = Router()

router.get(LINK, authMiddleware, validateRequestMiddleware(organizationIdParamSchema, 'params'), requireMembership(['STUDENT', 'LECTURER']), CalendarFeedController.getMyLink)
router.post(LINK, authMiddleware, validateRequestMiddleware(organizationIdParamSchema, 'params'), requireMembership(['STUDENT', 'LECTURER']), CalendarFeedController.resetMyLink)

/** A token as resetMyLink writes it: 32 random bytes in base64url */
const feedParamSchema = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{20,100}$/) })

// Mounted at /api/calendar, with no login: Google and Apple Calendar fetch it by the secret token alone
export const calendarFeedPublicRoutes = Router()

calendarFeedPublicRoutes.get('/:token.ics', validateRequestMiddleware(feedParamSchema, 'params'), CalendarFeedController.getFeed)

export default router
