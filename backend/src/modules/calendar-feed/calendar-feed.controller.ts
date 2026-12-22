import type { Response } from 'express'
import { sendError } from '@lib/httpError.ts'
import type { AuthRequest, TypedRequest } from '@lib/types.ts'
import type { OrganizationIdParam } from '@modules/organization/organization.types.ts'
import { CalendarFeedService } from './calendar-feed.service.ts'

type FeedParams = {
  token: string
}

export const CalendarFeedController = {
  getMyLink: async (req: AuthRequest & TypedRequest<unknown, OrganizationIdParam>, res: Response) => {
    try {
      const userId = req.user?.id
      if (!userId) return res.status(401).json({ error: 'Unauthorized' })
      const link = await CalendarFeedService.getMyLink({ organizationId: req.params.organizationId, userId })
      return res.status(200).json({ data: link })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch your calendar link' })
    }
  },

  resetMyLink: async (req: AuthRequest & TypedRequest<unknown, OrganizationIdParam>, res: Response) => {
    try {
      const userId = req.user?.id
      if (!userId) return res.status(401).json({ error: 'Unauthorized' })
      const link = await CalendarFeedService.resetMyLink({ organizationId: req.params.organizationId, userId })
      return res.status(200).json({ data: link })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to create your calendar link' })
    }
  },

  // Calendar apps read this with no login; the token in the address is the key
  getFeed: async (req: TypedRequest<unknown, FeedParams>, res: Response) => {
    try {
      const calendar = await CalendarFeedService.readFeed({ token: req.params.token, now: new Date() })
      if (!calendar) return res.status(404).type('text/plain').send('This calendar link no longer works.')
      return res.status(200).set({ 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="timetable.ics"', 'Cache-Control': 'private, max-age=300' }).send(calendar)
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to build the calendar' })
    }
  },
}
