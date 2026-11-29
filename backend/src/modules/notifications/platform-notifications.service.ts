// A platform admin's bell: their own platform notifications. Producers (organization events, the trial job) write the rows.
import type { NotificationItem, NotificationList, NotificationUnreadCount } from '@shigjetademy/shared/notifications'
import { HttpError } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import { LIST_LIMIT, notificationSelect, toNotificationItem } from './notification-item.ts'
import type { PlatformNotificationItemScope, PlatformNotificationScope } from './platform-notifications.types.ts'

/** A platform row has a user and no organization, so a school notification can never match */
const ownedBy = ({ userId }: PlatformNotificationScope) => ({ user_id: userId, organization_id: null }) as const

export const PlatformNotificationService = {
  list: async (scope: PlatformNotificationScope): Promise<NotificationList> => {
    const notifications = await prisma.notification.findMany({
      where: ownedBy(scope),
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      take: LIST_LIMIT,
      select: notificationSelect,
    })
    return notifications.map(toNotificationItem)
  },

  getUnreadCount: async (scope: PlatformNotificationScope): Promise<NotificationUnreadCount> => ({
    count: await prisma.notification.count({ where: { ...ownedBy(scope), read_at: null } }),
  }),

  /** Reading twice changes nothing: only an unread notification gets a read time */
  markRead: async ({ notificationId, ...scope }: PlatformNotificationItemScope): Promise<NotificationItem> => {
    const where = { ...ownedBy(scope), id: notificationId }
    await prisma.notification.updateMany({ where: { ...where, read_at: null }, data: { read_at: new Date() } })
    const notification = await prisma.notification.findFirst({ where, select: notificationSelect })
    if (!notification) throw new HttpError(404, 'Notification not found')
    return toNotificationItem(notification)
  },

  markAllRead: async (scope: PlatformNotificationScope): Promise<void> => {
    await prisma.notification.updateMany({ where: { ...ownedBy(scope), read_at: null }, data: { read_at: new Date() } })
  },
}
