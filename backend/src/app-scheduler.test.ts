import { afterEach, describe, expect, it, vi } from 'vitest'

const jobRuns = vi.hoisted(() => ({ cleanup: vi.fn(), sweep: vi.fn() }))

vi.mock('@modules/notifications/notification-jobs.ts', () => ({
  cleanupOldNotifications: jobRuns.cleanup,
  notifyDueAnnouncements: jobRuns.sweep,
  notificationJobs: [],
}))

const startScheduler = vi.hoisted(() => vi.fn())

vi.mock('@lib/scheduler.ts', () => ({ startScheduler }))

afterEach(() => {
  vi.useRealTimers()
})

describe('importing the app', () => {
  it('starts no timers, runs no job and never loads the scheduler', async () => {
    vi.useFakeTimers()
    vi.resetModules()

    await import('./app.ts')

    expect(vi.getTimerCount()).toBe(0)
    expect(jobRuns.cleanup).not.toHaveBeenCalled()
    expect(jobRuns.sweep).not.toHaveBeenCalled()
    expect(startScheduler).not.toHaveBeenCalled()
  })
})
