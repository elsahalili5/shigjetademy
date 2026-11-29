import type { Prisma } from '@generated/prisma/client.ts'
import type { PlatformNotificationType } from '@shigjetademy/shared/notifications'

export type NewPlatformNotification = {
  userId: string
  type: PlatformNotificationType
  title: string
  body: string
  link: string
  sourceId: string
}

type CreatePlatformNotificationsParams = {
  tx: Prisma.TransactionClient
  notifications: NewPlatformNotification[]
}

/** The unique index makes a repeat a no-op (ON CONFLICT DO NOTHING) */
export const createPlatformNotifications = async ({ tx, notifications }: CreatePlatformNotificationsParams): Promise<void> => {
  await tx.notification.createMany({
    data: notifications.map((item) => ({ user_id: item.userId, type: item.type, title: item.title, body: item.body, link: item.link, source_id: item.sourceId })),
    skipDuplicates: true,
  })
}
