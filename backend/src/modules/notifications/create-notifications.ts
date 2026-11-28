import type { Prisma } from '@generated/prisma/client.ts'
import type { NotificationType } from '@generated/prisma/enums.ts'

export type NewNotification = {
  membershipId: string
  organizationId: string
  type: NotificationType
  title: string
  body: string
  link: string
  sourceId: string
}

/** Keeps one insert well under the database's limit on query parameters */
const INSERT_CHUNK_SIZE = 1000

type CreateNotificationsParams = {
  tx: Prisma.TransactionClient
  notifications: NewNotification[]
}

/** The unique indexes make a repeat a no-op (ON CONFLICT DO NOTHING) */
export const createNotifications = async ({ tx, notifications }: CreateNotificationsParams): Promise<void> => {
  for (let start = 0; start < notifications.length; start += INSERT_CHUNK_SIZE) {
    await tx.notification.createMany({
      data: notifications
        .slice(start, start + INSERT_CHUNK_SIZE)
        .map((item) => ({ organization_id: item.organizationId, membership_id: item.membershipId, type: item.type, title: item.title, body: item.body, link: item.link, source_id: item.sourceId })),
      skipDuplicates: true,
    })
  }
}
