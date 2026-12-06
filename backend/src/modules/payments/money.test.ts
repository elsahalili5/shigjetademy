import { describe, expect, it } from 'vitest'
import { fromMinorUnits, splitPayment, splitRefund, toMinorUnits } from '@shigjetademy/shared/money'

const RATE = 300

describe('splitPayment', () => {
  it('keeps 3% for the platform and 97% for the institution, as in 100.00 giving 3.00 and 97.00', () => {
    expect(splitPayment({ grossMinor: 10_000, feeRateBps: RATE })).toEqual({ feeMinor: 300, netMinor: 9_700 })
  })

  it('rounds the fee half up to a whole minor unit', () => {
    expect(splitPayment({ grossMinor: 50, feeRateBps: RATE })).toEqual({ feeMinor: 2, netMinor: 48 })
    expect(splitPayment({ grossMinor: 49, feeRateBps: RATE })).toEqual({ feeMinor: 1, netMinor: 48 })
    expect(splitPayment({ grossMinor: 10, feeRateBps: RATE })).toEqual({ feeMinor: 0, netMinor: 10 })
    expect(splitPayment({ grossMinor: 1_999, feeRateBps: RATE })).toEqual({ feeMinor: 60, netMinor: 1_939 })
  })

  it('follows the rate it is given, not a fixed 3%', () => {
    expect(splitPayment({ grossMinor: 10_000, feeRateBps: 0 })).toEqual({ feeMinor: 0, netMinor: 10_000 })
    expect(splitPayment({ grossMinor: 10_000, feeRateBps: 250 })).toEqual({ feeMinor: 250, netMinor: 9_750 })
    expect(splitPayment({ grossMinor: 10_000, feeRateBps: 10_000 })).toEqual({ feeMinor: 10_000, netMinor: 0 })
  })

  it('always adds up to the gross, with a fee never above it, over many amounts', () => {
    for (let gross = 1; gross <= 5_000; gross += 7) {
      const { feeMinor, netMinor } = splitPayment({ grossMinor: gross, feeRateBps: RATE })
      expect(feeMinor + netMinor).toBe(gross)
      expect(feeMinor).toBeGreaterThanOrEqual(0)
      expect(feeMinor).toBeLessThanOrEqual(gross)
    }
  })

  it('handles the largest amount without losing precision', () => {
    expect(splitPayment({ grossMinor: 100_000_000, feeRateBps: RATE })).toEqual({ feeMinor: 3_000_000, netMinor: 97_000_000 })
  })
})

describe('splitRefund', () => {
  const payment = { feeMinor: 300, grossMinor: 10_000 }

  it('gives back the fee in proportion to the refund', () => {
    expect(splitRefund({ ...payment, refundedBeforeMinor: 0, refundMinor: 5_000 })).toEqual({ feeBackMinor: 150, netBackMinor: 4_850 })
  })

  it('gives back the whole fee for a full refund', () => {
    expect(splitRefund({ ...payment, refundedBeforeMinor: 0, refundMinor: 10_000 })).toEqual({ feeBackMinor: 300, netBackMinor: 9_700 })
  })

  it('never gives back more than the fee across partial refunds that add up to the payment', () => {
    const steps = [1_234, 2_345, 3_456, 2_965]
    let before = 0
    let feeBack = 0
    for (const refundMinor of steps) {
      feeBack += splitRefund({ ...payment, refundedBeforeMinor: before, refundMinor }).feeBackMinor
      before += refundMinor
    }
    expect(before).toBe(10_000)
    expect(feeBack).toBe(300)
  })
})

describe('toMinorUnits and fromMinorUnits', () => {
  it('reads an amount with up to two decimals, with a dot or a comma', () => {
    expect(toMinorUnits('12')).toBe(1_200)
    expect(toMinorUnits('12.5')).toBe(1_250)
    expect(toMinorUnits('12,50')).toBe(1_250)
    expect(toMinorUnits(' 0.05 ')).toBe(5)
  })

  it('refuses what is not an amount', () => {
    for (const text of ['', 'abc', '1.234', '-5', '1e3', '12.', '.5', '12345678']) {
      expect(toMinorUnits(text), text).toBeNull()
    }
  })

  it('writes minor units back with two decimals', () => {
    expect(fromMinorUnits(1_250)).toBe('12.50')
    expect(fromMinorUnits(5)).toBe('0.05')
  })
})
