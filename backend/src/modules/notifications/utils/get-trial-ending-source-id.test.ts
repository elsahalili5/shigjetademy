import { describe, expect, it } from 'vitest'
import { getTrialEndingSourceId } from './get-trial-ending-source-id.ts'

const ORGANIZATION_ID = '3f2b8c1e-5a4d-4e6f-9b7a-1c2d3e4f5a6b'

const TRIAL_ENDS_AT = new Date('2026-12-03T10:00:00.000Z')

describe('getTrialEndingSourceId', () => {
  it('is a version 5 uuid', () => {
    expect(getTrialEndingSourceId({ organizationId: ORGANIZATION_ID, trialEndsAt: TRIAL_ENDS_AT })).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })

  it('gives the same id for the same organization and end date', () => {
    const first = getTrialEndingSourceId({ organizationId: ORGANIZATION_ID, trialEndsAt: TRIAL_ENDS_AT })
    const second = getTrialEndingSourceId({ organizationId: ORGANIZATION_ID, trialEndsAt: new Date(TRIAL_ENDS_AT.getTime()) })
    expect(second).toBe(first)
  })

  it('gives another id for another organization', () => {
    const first = getTrialEndingSourceId({ organizationId: ORGANIZATION_ID, trialEndsAt: TRIAL_ENDS_AT })
    const other = getTrialEndingSourceId({ organizationId: '9d8c7b6a-1111-4222-8333-444455556666', trialEndsAt: TRIAL_ENDS_AT })
    expect(other).not.toBe(first)
  })

  it('gives another id for another end date', () => {
    const first = getTrialEndingSourceId({ organizationId: ORGANIZATION_ID, trialEndsAt: TRIAL_ENDS_AT })
    const extended = getTrialEndingSourceId({ organizationId: ORGANIZATION_ID, trialEndsAt: new Date('2026-12-04T10:00:00.000Z') })
    expect(extended).not.toBe(first)
  })
})
