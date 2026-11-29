import { createHash } from 'node:crypto'

type TrialEndingSourceIdParams = {
  organizationId: string
  trialEndsAt: Date
}

const UUID_VERSION_5 = 0x50

const UUID_VARIANT = 0x80

/** A uuid derived from the organization and its trial end date: the same end date always gives the same id, an extended trial a new one */
export const getTrialEndingSourceId = ({ organizationId, trialEndsAt }: TrialEndingSourceIdParams) => {
  const bytes = createHash('sha1').update(`${organizationId}:${trialEndsAt.toISOString()}`).digest().subarray(0, 16)
  bytes[6] = (bytes[6]! & 0x0f) | UUID_VERSION_5
  bytes[8] = (bytes[8]! & 0x3f) | UUID_VARIANT
  const hex = bytes.toString('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
