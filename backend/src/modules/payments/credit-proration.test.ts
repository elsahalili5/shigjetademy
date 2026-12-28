import { describe, expect, it } from 'vitest'
import { getUnusedDays, getUnusedMinor } from './credit-proration.ts'

describe('the unused part of a billing period', () => {
  it('counts the days after the move, the move day itself being used', () => {
    expect(getUnusedDays({ periodStart: '2026-12-01', periodEnd: '2026-12-31', lastUsedDay: '2026-12-28' })).toEqual({ totalDays: 31, unusedDays: 3 })
    // €100 for December, 3 of 31 days left: €9.67, rounded down
    expect(getUnusedMinor({ amountMinor: 10_000, periodStart: '2026-12-01', periodEnd: '2026-12-31', lastUsedDay: '2026-12-28' })).toBe(967)
  })

  it('gives nothing for a period that is over or ends on the day of the move', () => {
    expect(getUnusedMinor({ amountMinor: 10_000, periodStart: '2026-11-01', periodEnd: '2026-11-30', lastUsedDay: '2026-12-28' })).toBe(0)
    expect(getUnusedMinor({ amountMinor: 10_000, periodStart: '2026-12-01', periodEnd: '2026-12-31', lastUsedDay: '2026-12-31' })).toBe(0)
  })

  it('gives all of a period that hasn’t started, and almost all when moving on its first day', () => {
    expect(getUnusedMinor({ amountMinor: 10_000, periodStart: '2027-01-01', periodEnd: '2027-01-31', lastUsedDay: '2026-12-28' })).toBe(10_000)
    expect(getUnusedMinor({ amountMinor: 3_100, periodStart: '2026-12-01', periodEnd: '2026-12-31', lastUsedDay: '2026-12-01' })).toBe(3_000)
  })
})
