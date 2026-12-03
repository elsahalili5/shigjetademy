import { describe, expect, it } from 'vitest'
import { getReceiptNumber } from './receipt-number'

describe('getReceiptNumber', () => {
  it('is the same short upper-case number for the same invoice', () => {
    expect(getReceiptNumber('3f9a12bc-1111-4222-8333-444455556666')).toBe('RC-3F9A12BC')
  })
})
