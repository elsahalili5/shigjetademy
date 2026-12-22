import { describe, expect, it } from 'vitest'
import { formatRate, getFeeSplit } from './fee-split'

describe('getFeeSplit', () => {
  it('takes 3% of each student’s fee and leaves the rest to the school', () => {
    expect(getFeeSplit({ feeMinor: 10_000, students: 20, feeRateBps: 300 })).toEqual({ collectedMinor: 200_000, commissionMinor: 6_000, keptMinor: 194_000 })
  })

  it('rounds per payment like the ledger, so the parts always add up', () => {
    const split = getFeeSplit({ feeMinor: 4_550, students: 3, feeRateBps: 300 })

    expect(split.commissionMinor).toBe(411)
    expect(split.commissionMinor + split.keptMinor).toBe(split.collectedMinor)
  })

  it('takes nothing from a course with no fee', () => {
    expect(getFeeSplit({ feeMinor: 0, students: 30, feeRateBps: 300 })).toEqual({ collectedMinor: 0, commissionMinor: 0, keptMinor: 0 })
  })
})

describe('formatRate', () => {
  it('writes basis points as a percentage', () => {
    expect(formatRate(300)).toBe('3%')
  })
})
