// Notifies the recipients of scheduled announcements that have come due. Visibility needs no job, only the bell does, so a runner calls this on a timer.
import { Prisma } from '@generated/prisma/client.ts'
import type { StoredAudience } from '@modules/announcements/announcements.types.ts'
import { prisma } from '@lib/prisma.ts'
import { NotificationEvents } from './notification-events.ts'

/** One call claims this many announcements at most; the runner calls again while it returns a full batch */
export const SWEEP_BATCH_SIZE = 20

/** A batch of large audiences takes longer than the default 5 seconds */
const SWEEP_TIMEOUT_MS = 30_000

type SweepParams = {
  now: Date
  batchSize?: number
}

type ClaimedAnnouncement = {
  id: string
  organization_id: string
  author_membership_id: string
  title: string
  body: string
} & StoredAudience

/** Carries the id of the announcement whose transaction rolled back, so the sweep skips it for the rest of the call */
class AnnouncementFailure extends Error {
  readonly announcementId: string

  constructor({ announcementId, cause }: { announcementId: string; cause: unknown }) {
    super(`Failed to notify announcement ${announcementId}`, { cause })
    this.announcementId = announcementId
  }
}

/** Claims the next due announcement not in `skipIds` and notifies its audience, all in one transaction. Returns whether it found one. */
const notifyNextAnnouncement = async ({ at, skipIds }: { at: string; skipIds: string[] }): Promise<boolean> =>
  prisma.$transaction(
    async (tx) => {
      const [announcement] = await tx.$queryRaw<ClaimedAnnouncement[]>(Prisma.sql`
        UPDATE "Announcement" SET "notified_at" = ${at}::timestamp
        WHERE "id" IN (
          SELECT "id" FROM "Announcement"
          WHERE "notified_at" IS NULL AND "status" IN ('PUBLISHED', 'SCHEDULED') AND "publish_at" <= ${at}::timestamp AND "id" <> ALL(${skipIds}::uuid[])
          ORDER BY "publish_at"
          LIMIT 1
          FOR UPDATE SKIP LOCKED
        )
        RETURNING "id", "organization_id", "author_membership_id", "title", "body", "audience_kind", "audience_role", "course_id", "group_id"
      `)
      if (!announcement) return false
      try {
        await NotificationEvents.announcementPublished({ tx, announcement })
      } catch (error) {
        throw new AnnouncementFailure({ announcementId: announcement.id, cause: error })
      }
      return true
    },
    { timeout: SWEEP_TIMEOUT_MS },
  )

/**
 * Notifies up to `batchSize` announcements that are out but not yet notified, each in its own transaction: a failure rolls back that announcement only, and the next tick retries it.
 * FOR UPDATE SKIP LOCKED lets overlapping runs take different announcements. Returns how many it notified.
 */
export const sweepScheduledAnnouncements = async ({ now, batchSize = SWEEP_BATCH_SIZE }: SweepParams): Promise<number> => {
  // The same rule as the announcements' own: published or scheduled, with its time passed
  const at = now.toISOString()
  const failedIds: string[] = []
  let notified = 0
  while (notified < batchSize) {
    try {
      if (!(await notifyNextAnnouncement({ at, skipIds: failedIds }))) break
      notified += 1
    } catch (error) {
      if (!(error instanceof AnnouncementFailure)) throw error
      console.error(error.message, error.cause)
      failedIds.push(error.announcementId)
    }
  }
  return notified
}
