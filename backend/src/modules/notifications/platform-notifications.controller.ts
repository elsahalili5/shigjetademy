import type { Response } from 'express'
import { HttpError, sendError } from '@lib/httpError.ts'
import type { AuthRequest, TypedRequest } from '@lib/types.ts'
import { PlatformNotificationService } from './platform-notifications.service.ts'
import type { PlatformNotificationParam, PlatformNotificationScope } from './platform-notifications.types.ts'

type PlatformNotificationRequest = AuthRequest & TypedRequest<unknown, PlatformNotificationParam>

/** The route already checked the caller is a platform admin, so the throw only guards the type */
const findScope = (req: AuthRequest): PlatformNotificationScope => {
  const userId = req.user?.id
  if (!userId) throw new HttpError(401, 'Unauthorized')
  return { userId }
}

export const PlatformNotificationController = {
  list: async (req: AuthRequest, res: Response) => {
    try {
      return res.status(200).json({ data: await PlatformNotificationService.list(findScope(req)) })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch your notifications' })
    }
  },

  getUnreadCount: async (req: AuthRequest, res: Response) => {
    try {
      return res.status(200).json({ data: await PlatformNotificationService.getUnreadCount(findScope(req)) })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch your unread notifications' })
    }
  },

  markRead: async (req: PlatformNotificationRequest, res: Response) => {
    try {
      const scope = findScope(req)
      return res.status(200).json({ data: await PlatformNotificationService.markRead({ ...scope, notificationId: req.params.notificationId }) })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to mark the notification as read' })
    }
  },

  markAllRead: async (req: AuthRequest, res: Response) => {
    try {
      await PlatformNotificationService.markAllRead(findScope(req))
      return res.status(204).send()
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to mark your notifications as read' })
    }
  },
}
