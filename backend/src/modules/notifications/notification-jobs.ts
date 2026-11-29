import type { Job } from '@lib/scheduler.ts'
import { NotificationService } from './notifications.service.ts'
import { notifyTrialEndingOrganizations } from './trial-ending-notifications.ts'
import { SWEEP_BATCH_SIZE, sweepScheduledAnnouncements } from './announcement-sweep.ts'

const ANNOUNCEMENT_SWEEP_INTERVAL_MS = 60_000

const CLEANUP_HOUR = 3

const CLEANUP_MINUTE = 0

/** One tick drains at most this many batches, so a backlog cannot hold the job for good; the next tick continues */
export const MAX_SWEEPS_PER_TICK = 50

export const cleanupOldNotifications = async () => {
  const count = await NotificationService.deleteOld({ now: new Date() })
  if (count > 0) console.log(`Deleted ${count} notifications past their retention period`)
}

/** Sweeps while batches come back full. A failed announcement is logged and skipped by the sweep; it rolled back, so the next tick retries it. */
export const notifyDueAnnouncements = async () => {
  for (let sweep = 0; sweep < MAX_SWEEPS_PER_TICK; sweep++) {
    const notified = await sweepScheduledAnnouncements({ now: new Date() })
    if (notified < SWEEP_BATCH_SIZE) return
  }
}

export const notifyTrialEnding = () => notifyTrialEndingOrganizations({ now: new Date() })

/** All are safe on several server instances: the sweep claims rows with SKIP LOCKED and the cleanup and the trial notices are idempotent */
export const notificationJobs: Job[] = [
  { name: 'cleanupOldNotifications', run: cleanupOldNotifications, schedule: { kind: 'daily', hour: CLEANUP_HOUR, minute: CLEANUP_MINUTE, runOnStart: true } },
  { name: 'notifyTrialEnding', run: notifyTrialEnding, schedule: { kind: 'daily', hour: CLEANUP_HOUR, minute: CLEANUP_MINUTE, runOnStart: true } },
  { name: 'notifyDueAnnouncements', run: notifyDueAnnouncements, schedule: { kind: 'every', intervalMs: ANNOUNCEMENT_SWEEP_INTERVAL_MS, runOnStart: true } },
]
