import type { Job } from '@lib/scheduler.ts'
import { deleteStaleUnconfirmedAccounts } from './unconfirmed-accounts.ts'

const CLEANUP_HOUR = 3
const CLEANUP_MINUTE = 30

export const cleanupUnconfirmedAccounts = async () => {
  const count = await deleteStaleUnconfirmedAccounts({ now: new Date() })
  if (count > 0) console.log(`Deleted ${count} accounts whose email was never confirmed`)
}

/** Safe on several server instances: the delete is idempotent */
export const authJobs: Job[] = [{ name: 'cleanupUnconfirmedAccounts', run: cleanupUnconfirmedAccounts, schedule: { kind: 'daily', hour: CLEANUP_HOUR, minute: CLEANUP_MINUTE, runOnStart: true } }]
