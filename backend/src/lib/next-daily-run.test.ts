import { afterEach, describe, expect, it } from 'vitest'
import { getNextDailyRun } from './next-daily-run.ts'

const ORIGINAL_TZ = process.env.TZ

afterEach(() => {
  process.env.TZ = ORIGINAL_TZ
})

const at = (...parts: [number, number, number, number?, number?, number?]) => new Date(parts[0], parts[1] - 1, ...(parts.slice(2) as [number, number?, number?, number?]))

describe('getNextDailyRun', () => {
  it('returns the same day when the time is still ahead', () => {
    expect(getNextDailyRun({ after: at(2026, 11, 28, 2, 59, 30), hour: 3, minute: 0 })).toEqual(at(2026, 11, 28, 3, 0, 0))
  })

  it('returns the next day when the time has passed', () => {
    expect(getNextDailyRun({ after: at(2026, 11, 28, 3, 0, 1), hour: 3, minute: 0 })).toEqual(at(2026, 11, 29, 3, 0, 0))
  })

  it('returns the next day when called exactly at the time', () => {
    expect(getNextDailyRun({ after: at(2026, 11, 28, 3, 0, 0), hour: 3, minute: 0 })).toEqual(at(2026, 11, 29, 3, 0, 0))
  })

  it('rolls over the month', () => {
    expect(getNextDailyRun({ after: at(2026, 11, 30, 4, 0, 0), hour: 3, minute: 0 })).toEqual(at(2026, 12, 1, 3, 0, 0))
  })

  it('rolls over the year', () => {
    expect(getNextDailyRun({ after: at(2026, 12, 31, 23, 59, 59), hour: 3, minute: 0 })).toEqual(at(2027, 1, 1, 3, 0, 0))
  })

  it('rolls over a leap day', () => {
    expect(getNextDailyRun({ after: at(2028, 2, 28, 12, 0, 0), hour: 3, minute: 30 })).toEqual(at(2028, 2, 29, 3, 30, 0))
  })

  it('keeps 03:00 local across a spring-forward change, 23 hours later', () => {
    process.env.TZ = 'Europe/Berlin'
    const next = getNextDailyRun({ after: new Date('2026-03-28T03:30:00+01:00'), hour: 3, minute: 0 })
    expect(next.toISOString()).toBe('2026-03-29T01:00:00.000Z')
    const afterChange = getNextDailyRun({ after: next, hour: 4, minute: 0 })
    expect(afterChange.toISOString()).toBe('2026-03-29T02:00:00.000Z')
  })

  it('keeps 03:00 local across a fall-back change, 25 hours later', () => {
    process.env.TZ = 'Europe/Berlin'
    const next = getNextDailyRun({ after: new Date('2026-10-25T03:00:00+01:00'), hour: 3, minute: 0 })
    expect(next.toISOString()).toBe('2026-10-26T02:00:00.000Z')
  })
})
