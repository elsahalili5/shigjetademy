import type { Response } from 'express'
import { HttpError, sendError } from '@lib/httpError.ts'
import type { AuthRequest, TypedRequest } from '@lib/types.ts'
import type { OrganizationIdParam } from '@modules/organization/organization.types.ts'
import { NotificationService } from './notifications.service.ts'
import type { NotificationParam, NotificationScope } from './notifications.types.ts'

type OrganizationRequest = AuthRequest & TypedRequest<unknown, OrganizationIdParam>

type NotificationRequest = AuthRequest & TypedRequest<unknown, NotificationParam>

/** The caller's seat in the organization of the path; the route already checked they are a member, so the throw only guards the type */
const findScope = (req: AuthRequest): NotificationScope => {
  const membership = req.user?.memberships.find((item) => item.organization.id === req.params.organizationId)
  if (!membership) throw new HttpError(401, 'Unauthorized')
  return { organizationId: membership.organization.id, membershipId: membership.id }
}

export const NotificationController = {
  list: async (req: OrganizationRequest, res: Response) => {
    try {
      const scope = findScope(req)
      return res.status(200).json({ data: await NotificationService.list(scope) })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch your notifications' })
    }
  },

  getUnreadCount: async (req: OrganizationRequest, res: Response) => {
    try {
      const scope = findScope(req)
      return res.status(200).json({ data: await NotificationService.getUnreadCount(scope) })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch your unread notifications' })
    }
  },

  markRead: async (req: NotificationRequest, res: Response) => {
    try {
      const scope = findScope(req)
      return res.status(200).json({ data: await NotificationService.markRead({ ...scope, notificationId: req.params.notificationId }) })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to mark the notification as read' })
    }
  },

  markAllRead: async (req: OrganizationRequest, res: Response) => {
    try {
      const scope = findScope(req)
      await NotificationService.markAllRead(scope)
      return res.status(204).send()
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to mark your notifications as read' })
    }
  },
}
