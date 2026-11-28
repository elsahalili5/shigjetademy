import { Prisma } from '@generated/prisma/client.ts'
import type { NewNotification } from './create-notifications.ts'

/** A statement that finds a recipient's unread row read in between is retried; the second pass inserts a fresh one, so a third is only for a row inserted in between */
const MAX_ATTEMPTS = 3

type UpsertUnreadNotificationsParams = {
  tx: Prisma.TransactionClient
  /** Inbox messages: one unread row per recipient and conversation */
  notifications: NewNotification[]
}

const toRow = (item: NewNotification) =>
  Prisma.sql`(gen_random_uuid(), ${item.organizationId}::uuid, ${item.membershipId}::uuid, ${item.type}::"NotificationType", ${item.title}, ${item.body}, ${item.link}, ${item.sourceId}::uuid, now())`

/**
 * Inserts each notification, or refreshes the recipient's unread one for the same source.
 * The conflict target is the partial unique index on unread inbox rows, so a read row is never a conflict and a message that races a read becomes a new unread row.
 * The `WHERE read_at IS NULL` is a redundant guard: a recipient it skips gets no id back and goes round again.
 */
export const upsertUnreadNotifications = async ({ tx, notifications }: UpsertUnreadNotificationsParams): Promise<void> => {
  let pending = notifications
  for (let attempt = 0; attempt < MAX_ATTEMPTS && pending.length > 0; attempt += 1) {
    const done = await tx.$queryRaw<{ membership_id: string }[]>(Prisma.sql`
      INSERT INTO "Notification" ("id", "organization_id", "membership_id", "type", "title", "body", "link", "source_id", "created_at")
      VALUES ${Prisma.join(pending.map(toRow))}
      ON CONFLICT ("membership_id", "source_id") WHERE "type" = 'INBOX_MESSAGE' AND "read_at" IS NULL
      DO UPDATE SET "title" = EXCLUDED."title", "body" = EXCLUDED."body", "link" = EXCLUDED."link", "created_at" = EXCLUDED."created_at"
      WHERE "Notification"."read_at" IS NULL
      RETURNING "membership_id"`)
    const doneIds = new Set(done.map((row) => row.membership_id))
    pending = pending.filter((item) => !doneIds.has(item.membershipId))
  }
  if (pending.length > 0) throw new Error('Could not write the unread notifications')
}
