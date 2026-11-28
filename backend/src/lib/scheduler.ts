import { getNextDailyRun } from './next-daily-run.ts'

/** setTimeout fires at once for a delay above 2^31 - 1 ms */
const MAX_TIMEOUT_MS = 2_147_483_647

type EverySchedule = { kind: 'every'; intervalMs: number; runOnStart?: boolean }

type DailySchedule = { kind: 'daily'; hour: number; minute: number; runOnStart?: boolean }

export type Job = {
  name: string
  run: () => Promise<void> | void
  schedule: EverySchedule | DailySchedule
}

type StartSchedulerParams = {
  jobs: Job[]
  now?: () => Date
}

/**
 * Runs jobs on timers inside this process. A job never overlaps itself, and a failure is logged and does not stop later runs.
 * Timers are unref'd: the HTTP server keeps the process alive, the scheduler must not.
 * `stop()` clears every timer and starts nothing new; a run already in flight finishes.
 */
export const startScheduler = ({ jobs, now = () => new Date() }: StartSchedulerParams) => {
  let isStopped = false
  const timers = new Set<NodeJS.Timeout>()

  const track = (timer: NodeJS.Timeout) => {
    timer.unref()
    timers.add(timer)
    return timer
  }

  const startRunner = (job: Job) => {
    let isRunning = false

    const trigger = async () => {
      if (isStopped) return
      if (isRunning) {
        console.warn(`Skipped scheduled job "${job.name}": the previous run is still going`)
        return
      }
      isRunning = true
      try {
        await job.run()
      } catch (error) {
        console.error(`Scheduled job "${job.name}" failed`, error)
      } finally {
        isRunning = false
      }
    }

    // Recomputes the target from the clock on every arm, so a DST change or an early timer never causes a double run
    const armDaily = ({ hour, minute }: DailySchedule) => {
      if (isStopped) return
      const target = getNextDailyRun({ after: now(), hour, minute })
      const timer = track(
        setTimeout(
          () => {
            timers.delete(timer)
            if (now().getTime() >= target.getTime()) void trigger()
            armDaily({ kind: 'daily', hour, minute })
          },
          Math.min(target.getTime() - now().getTime(), MAX_TIMEOUT_MS),
        ),
      )
    }

    const { schedule } = job
    if (schedule.runOnStart) void trigger()
    if (schedule.kind === 'every') {
      track(setInterval(() => void trigger(), schedule.intervalMs))
    } else {
      armDaily(schedule)
    }
  }

  for (const job of jobs) startRunner(job)

  return {
    stop: () => {
      isStopped = true
      for (const timer of timers) clearTimeout(timer)
      timers.clear()
    },
  }
}
