import type { Prisma } from '@generated/prisma/client.ts'
import type { NotificationItem } from '@shigjetademy/shared/notifications'

/** A list holds this many notifications at most, newest first */
export const LIST_LIMIT = 30

export const notificationSelect = {
  id: true,
  type: true,
  title: true,
  body: true,
  link: true,
  read_at: true,
  created_at: true,
} as const satisfies Prisma.NotificationSelect

type StoredNotification = Prisma.NotificationGetPayload<{ select: typeof notificationSelect }>

export const toNotificationItem = (notification: StoredNotification): NotificationItem => ({
  ...notification,
  read_at: notification.read_at?.toISOString() ?? null,
  created_at: notification.created_at.toISOString(),
})
