import type { MemberRole } from '@shigjetademy/shared/auth'
import type { OrganizationSector, OrganizationStatus, OrganizationTypeValue } from '@shigjetademy/shared/organization'

export const ORGANIZATION_TYPE_LABELS = {
  SCHOOL: 'School',
  KINDERGARTEN: 'Kindergarten',
  ACADEMY: 'Academy',
  TRAINING_CENTRE: 'Training centre',
  INDEPENDENT_LECTURER: 'Independent lecturer',
  OTHER: 'Other',
} as const satisfies Record<OrganizationTypeValue, string>

export const ORGANIZATION_SECTOR_LABELS = {
  PUBLIC: 'Public',
  PRIVATE: 'Private',
} as const satisfies Record<OrganizationSector, string>

/** What the sector means for the people in the organization, in one line */
export const ORGANIZATION_SECTOR_HINTS = {
  PUBLIC: 'Run by the state or a municipality. Nobody’s access is ever paused over unpaid fees.',
  PRIVATE: 'Privately run. A student’s access pauses 30 days after a fee falls overdue, until it’s paid.',
} as const satisfies Record<OrganizationSector, string>

export const ORGANIZATION_STATUS_LABELS = {
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
  DEACTIVATED: 'Deactivated',
} as const satisfies Record<OrganizationStatus, string>

export const ORGANIZATION_STATUS_CHIPS = {
  ACTIVE: 'chip--green',
  SUSPENDED: 'chip--coral',
  DEACTIVATED: 'chip--navy',
} as const satisfies Record<OrganizationStatus, string>

/** Role names for counts like "1 owner" and "12 students" */
export const MEMBER_ROLE_NOUNS = {
  OWNER: { one: 'owner', other: 'owners' },
  ADMIN: { one: 'school admin', other: 'school admins' },
  LECTURER: { one: 'lecturer', other: 'lecturers' },
  STUDENT: { one: 'student', other: 'students' },
  GUARDIAN: { one: 'parent', other: 'parents' },
} as const satisfies Record<MemberRole, { one: string; other: string }>
