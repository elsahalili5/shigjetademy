import type { Job } from '@lib/scheduler.ts'
import { sendAbsenceAlerts } from './absence-alerts.ts'

const ABSENCE_ALERT_INTERVAL_MS = 60_000

export const runAbsenceAlerts = async () => {
  const count = await sendAbsenceAlerts()
  if (count > 0) console.log(`Told parents about ${count} absences`)
}

/** Safe on several server instances: each absence is claimed before anyone is told */
export const attendanceJobs: Job[] = [{ name: 'sendAbsenceAlerts', run: runAbsenceAlerts, schedule: { kind: 'every', intervalMs: ABSENCE_ALERT_INTERVAL_MS, runOnStart: true } }]
