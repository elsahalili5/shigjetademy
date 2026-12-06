import { describe, expect, it } from 'vitest'
import { getPresetRange } from './date-range'

describe('getPresetRange', () => {
  it('covers the whole month, whatever its length', () => {
    expect(getPresetRange({ preset: 'this-month', today: '2026-12-04' })).toEqual({ from: '2026-12-01', to: '2026-12-31' })
    expect(getPresetRange({ preset: 'this-month', today: '2028-02-10' })).toEqual({ from: '2028-02-01', to: '2028-02-29' })
  })

  it('goes back across the new year for last month', () => {
    expect(getPresetRange({ preset: 'last-month', today: '2027-01-15' })).toEqual({ from: '2026-12-01', to: '2026-12-31' })
    expect(getPresetRange({ preset: 'last-month', today: '2026-12-04' })).toEqual({ from: '2026-11-01', to: '2026-11-30' })
  })

  it('covers the whole year, this one or last', () => {
    expect(getPresetRange({ preset: 'this-year', today: '2026-12-04' })).toEqual({ from: '2026-01-01', to: '2026-12-31' })
    expect(getPresetRange({ preset: 'last-year', today: '2026-12-04' })).toEqual({ from: '2025-01-01', to: '2025-12-31' })
  })
})
