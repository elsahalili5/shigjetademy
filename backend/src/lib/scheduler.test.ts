import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startScheduler, type Job } from './scheduler.ts'

const MINUTE_MS = 60_000
const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS

const everyJob = ({ run, runOnStart }: { run: Job['run']; runOnStart?: boolean }): Job => ({ name: 'tick', run, schedule: { kind: 'every', intervalMs: MINUTE_MS, runOnStart } })

const dailyJob = (run: Job['run']): Job => ({ name: 'nightly', run, schedule: { kind: 'daily', hour: 3, minute: 0 } })

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('every jobs', () => {
  it('first runs after one interval, then each interval', async () => {
    const run = vi.fn()
    const scheduler = startScheduler({ jobs: [everyJob({ run })] })

    expect(run).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(MINUTE_MS - 1)
    expect(run).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(run).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(2 * MINUTE_MS)
    expect(run).toHaveBeenCalledTimes(3)
    scheduler.stop()
  })

  it('runs once at start with runOnStart, then each interval', async () => {
    const run = vi.fn()
    const scheduler = startScheduler({ jobs: [everyJob({ run, runOnStart: true })] })

    expect(run).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(MINUTE_MS)
    expect(run).toHaveBeenCalledTimes(2)
    scheduler.stop()
  })
})

describe('daily jobs', () => {
  it('started at 02:59:30 local runs at 03:00 and again the next day', async () => {
    vi.setSystemTime(new Date(2026, 10, 28, 2, 59, 30))
    const run = vi.fn()
    const scheduler = startScheduler({ jobs: [dailyJob(run)] })

    await vi.advanceTimersByTimeAsync(29_999)
    expect(run).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(run).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(DAY_MS)
    expect(run).toHaveBeenCalledTimes(2)
    scheduler.stop()
  })

  it('started at 03:00:01 waits for the next day', async () => {
    vi.setSystemTime(new Date(2026, 10, 28, 3, 0, 1))
    const run = vi.fn()
    const scheduler = startScheduler({ jobs: [dailyJob(run)] })

    await vi.advanceTimersByTimeAsync(DAY_MS - 2000)
    expect(run).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1000)
    expect(run).toHaveBeenCalledTimes(1)
    scheduler.stop()
  })

  it('does not run twice when its timer fires before the target', async () => {
    vi.setSystemTime(new Date(2026, 10, 28, 2, 0, 0))
    const run = vi.fn()
    let skewMs = 0
    const scheduler = startScheduler({ jobs: [dailyJob(run)], now: () => new Date(Date.now() + skewMs) })

    // The clock the scheduler reads falls 5 seconds behind the timers, so its timer fires 5 seconds early
    skewMs = -5000
    await vi.advanceTimersByTimeAsync(HOUR_MS)
    expect(run).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(5000)
    expect(run).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(10_000)
    expect(run).toHaveBeenCalledTimes(1)
    scheduler.stop()
  })

  it('runs on start when asked, before its first 03:00', async () => {
    vi.setSystemTime(new Date(2026, 10, 28, 12, 0, 0))
    const run = vi.fn()
    const scheduler = startScheduler({ jobs: [{ name: 'nightly', run, schedule: { kind: 'daily', hour: 3, minute: 0, runOnStart: true } }] })

    expect(run).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(15 * HOUR_MS)
    expect(run).toHaveBeenCalledTimes(2)
    scheduler.stop()
  })
})

describe('overlap', () => {
  it('skips ticks while a run is in flight and runs again once it resolves', async () => {
    let release = () => {}
    const run = vi.fn(() => new Promise<void>((resolve) => (release = resolve)))
    const scheduler = startScheduler({ jobs: [everyJob({ run })] })

    await vi.advanceTimersByTimeAsync(3 * MINUTE_MS)
    expect(run).toHaveBeenCalledTimes(1)
    expect(console.warn).toHaveBeenCalled()

    release()
    await vi.advanceTimersByTimeAsync(MINUTE_MS)
    expect(run).toHaveBeenCalledTimes(2)
    scheduler.stop()
  })
})

describe('failures', () => {
  it('reports a sync throw with the job name and still runs the next tick', async () => {
    const error = new Error('sync boom')
    const run = vi.fn(() => {
      throw error
    })
    const scheduler = startScheduler({ jobs: [everyJob({ run })] })

    await vi.advanceTimersByTimeAsync(2 * MINUTE_MS)

    expect(run).toHaveBeenCalledTimes(2)
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('"tick"'), error)
    scheduler.stop()
  })

  it('reports a rejected promise and still runs the next tick', async () => {
    const error = new Error('async boom')
    const run = vi.fn(() => Promise.reject(error))
    const scheduler = startScheduler({ jobs: [everyJob({ run })] })

    await vi.advanceTimersByTimeAsync(2 * MINUTE_MS)

    expect(run).toHaveBeenCalledTimes(2)
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('"tick"'), error)
    scheduler.stop()
  })

  it('reports a failing run on start without throwing from startScheduler', () => {
    const run = vi.fn(() => Promise.reject(new Error('boot')))

    expect(() => startScheduler({ jobs: [everyJob({ run, runOnStart: true })] }).stop()).not.toThrow()
  })
})

describe('stop', () => {
  it('clears every timer and starts nothing new', async () => {
    const every = vi.fn()
    const daily = vi.fn()
    const scheduler = startScheduler({ jobs: [everyJob({ run: every }), dailyJob(daily)] })
    expect(vi.getTimerCount()).toBe(2)

    scheduler.stop()

    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(2 * DAY_MS)
    expect(every).not.toHaveBeenCalled()
    expect(daily).not.toHaveBeenCalled()
  })

  it('lets an in-flight run finish and does not re-arm afterwards', async () => {
    let release = () => {}
    const finished = vi.fn()
    const run = vi.fn(async () => {
      await new Promise<void>((resolve) => (release = resolve))
      finished()
    })
    const scheduler = startScheduler({ jobs: [everyJob({ run })] })
    await vi.advanceTimersByTimeAsync(MINUTE_MS)

    scheduler.stop()
    release()
    await vi.advanceTimersByTimeAsync(5 * MINUTE_MS)

    expect(finished).toHaveBeenCalledTimes(1)
    expect(run).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('isolation', () => {
  it('two schedulers do not share state', async () => {
    const first = vi.fn(() => new Promise<void>(() => {}))
    const second = vi.fn()
    const one = startScheduler({ jobs: [everyJob({ run: first })] })
    const two = startScheduler({ jobs: [everyJob({ run: second })] })

    await vi.advanceTimersByTimeAsync(2 * MINUTE_MS)
    expect(second).toHaveBeenCalledTimes(2)

    one.stop()
    await vi.advanceTimersByTimeAsync(MINUTE_MS)
    expect(second).toHaveBeenCalledTimes(3)
    two.stop()
  })
})
