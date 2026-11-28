// A member's bell: their own notifications in the organization of the path. Producers (announcements, assignments, tests, inbox) write the rows.
import type { Prisma } from '@generated/prisma/client.ts'
import type { NotificationItem, NotificationList, NotificationUnreadCount } from '@shigjetademy/shared/notifications'
import { HttpError } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import type { NotificationItemScope, NotificationScope } from './notifications.types.ts'

/** The list holds this many notifications at most, newest first */
const LIST_LIMIT = 30

/** Notifications older than this are deleted for everyone */
export const NOTIFICATION_RETENTION_DAYS = 90

const ONE_DAY_MS = 86_400_000

const notificationSelect = {
  id: true,
  type: true,
  title: true,
  body: true,
  link: true,
  read_at: true,
  created_at: true,
} as const satisfies Prisma.NotificationSelect

type StoredNotification = Prisma.NotificationGetPayload<{ select: typeof notificationSelect }>

const toNotificationItem = (notification: StoredNotification): NotificationItem => ({
  ...notification,
  read_at: notification.read_at?.toISOString() ?? null,
  created_at: notification.created_at.toISOString(),
})

const ownedBy = ({ organizationId, membershipId }: NotificationScope) => ({ organization_id: organizationId, membership_id: membershipId }) as const

type DeleteOldParams = {
  now: Date
}

export const NotificationService = {
  list: async (scope: NotificationScope): Promise<NotificationList> => {
    const notifications = await prisma.notification.findMany({
      where: ownedBy(scope),
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      take: LIST_LIMIT,
      select: notificationSelect,
    })
    return notifications.map(toNotificationItem)
  },

  getUnreadCount: async (scope: NotificationScope): Promise<NotificationUnreadCount> => ({
    count: await prisma.notification.count({ where: { ...ownedBy(scope), read_at: null } }),
  }),

  /** Reading twice changes nothing: only an unread notification gets a read time */
  markRead: async ({ notificationId, ...scope }: NotificationItemScope): Promise<NotificationItem> => {
    const where = { ...ownedBy(scope), id: notificationId }
    await prisma.notification.updateMany({ where: { ...where, read_at: null }, data: { read_at: new Date() } })
    const notification = await prisma.notification.findFirst({ where, select: notificationSelect })
    if (!notification) throw new HttpError(404, 'Notification not found')
    return toNotificationItem(notification)
  },

  markAllRead: async (scope: NotificationScope): Promise<void> => {
    await prisma.notification.updateMany({ where: { ...ownedBy(scope), read_at: null }, data: { read_at: new Date() } })
  },

  /** Deletes every member's notifications created more than the retention period before `now`; returns how many */
  deleteOld: async ({ now }: DeleteOldParams): Promise<number> => {
    const cutoff = new Date(now.getTime() - NOTIFICATION_RETENTION_DAYS * ONE_DAY_MS)
    const { count } = await prisma.notification.deleteMany({ where: { created_at: { lt: cutoff } } })
    return count
  },
}
