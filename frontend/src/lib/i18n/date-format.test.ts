import { describe, expect, it } from 'vitest'
import { createAlbanianFallbackFormat } from './date-format'

const LESSON = new Date('2026-12-17T10:00:00.000Z')

describe('Albanian dates in a browser without Albanian', () => {
  it('writes the day first, the month in Albanian and a 24-hour clock', () => {
    expect(createAlbanianFallbackFormat({ dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(LESSON)).toBe('17 dhj 2026, 10:00')
  })

  it('names weekdays and whole months in Albanian', () => {
    expect(createAlbanianFallbackFormat({ weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(LESSON)).toBe('enj 17 dhj')
    expect(createAlbanianFallbackFormat({ day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date('2026-09-01T00:00:00.000Z'))).toBe('1 shtator 2026')
  })

  it('keeps the parts apart, so the organization’s date order still works', () => {
    const parts = createAlbanianFallbackFormat({ day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).formatToParts(LESSON)
    expect(parts.find((part) => part.type === 'month')?.value).toBe('dhj')
  })
})
