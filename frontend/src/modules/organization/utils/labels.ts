import type { OrganizationType } from '@shigjetademy/shared'
import type { MemberRole } from '@shigjetademy/shared/auth'
import type { OrganizationSector, OrganizationStatus, OrganizationTypeValue } from '@shigjetademy/shared/organization'
import { localized } from '#/lib/i18n'

/** The names the profile form sends for each type, in English whatever the language: the server reads these */
export const ORGANIZATION_TYPE_NAMES = {
  SCHOOL: 'School',
  KINDERGARTEN: 'Kindergarten',
  ACADEMY: 'Academy',
  TRAINING_CENTRE: 'Training centre',
  INDEPENDENT_LECTURER: 'Independent lecturer',
  OTHER: 'Other',
} as const satisfies Record<OrganizationTypeValue, string>

export const ORGANIZATION_TYPE_LABELS = localized({
  en: {
    SCHOOL: 'School',
    KINDERGARTEN: 'Kindergarten',
    ACADEMY: 'Academy',
    TRAINING_CENTRE: 'Training centre',
    INDEPENDENT_LECTURER: 'Independent lecturer',
    OTHER: 'Other',
  } satisfies Record<OrganizationTypeValue, string>,
  sq: {
    SCHOOL: "Shkollë",
    KINDERGARTEN: "Kopsht",
    ACADEMY: "Akademi",
    TRAINING_CENTRE: "Qendër trajnimi",
    INDEPENDENT_LECTURER: "Ligjërues i pavarur",
    OTHER: "Tjetër",
  },
})

export const ORGANIZATION_SECTOR_LABELS = localized({
  en: {
    PUBLIC: 'Public',
    PRIVATE: 'Private',
  } satisfies Record<OrganizationSector, string>,
  sq: {
    PUBLIC: "Publike",
    PRIVATE: "Private",
  },
})

/** What the sector means for the people in the organization, in one line */
export const ORGANIZATION_SECTOR_HINTS = localized({
  en: {
    PUBLIC: 'Run by the state or a municipality. Nobody’s access is ever paused over unpaid fees.',
    PRIVATE: 'Privately run. A student’s access pauses 30 days after a fee falls overdue, until it’s paid.',
  } satisfies Record<OrganizationSector, string>,
  sq: {
    PUBLIC: "Drejtohet nga shteti ose komuna. Qasja e askujt nuk pezullohet kurrë për tarifa të papaguara.",
    PRIVATE: "Drejtohet privatisht. Qasja e një nxënësi pezullohet 30 ditë pasi një tarifë kalon afatin, derisa të paguhet.",
  },
})

export const ORGANIZATION_STATUS_LABELS = localized({
  en: {
    ACTIVE: 'Active',
    SUSPENDED: 'Suspended',
    DEACTIVATED: 'Deactivated',
  } satisfies Record<OrganizationStatus, string>,
  sq: {
    ACTIVE: "Aktive",
    SUSPENDED: "E pezulluar",
    DEACTIVATED: "E çaktivizuar",
  },
})

export const ORGANIZATION_STATUS_CHIPS = {
  ACTIVE: 'chip--green',
  SUSPENDED: 'chip--coral',
  DEACTIVATED: 'chip--navy',
} as const satisfies Record<OrganizationStatus, string>

/** Role names for counts like "1 owner" and "12 students" */
export const MEMBER_ROLE_NOUNS = localized({
  en: {
    OWNER: { one: 'owner', other: 'owners' },
    ADMIN: { one: 'school admin', other: 'school admins' },
    LECTURER: { one: 'lecturer', other: 'lecturers' },
    STUDENT: { one: 'student', other: 'students' },
    GUARDIAN: { one: 'parent', other: 'parents' },
  } satisfies Record<MemberRole, { one: string; other: string }>,
  sq: {
    OWNER: { one: 'pronar', other: 'pronarë' },
    ADMIN: { one: 'administrator shkolle', other: 'administratorë shkolle' },
    LECTURER: { one: 'ligjërues', other: 'ligjërues' },
    STUDENT: { one: 'nxënës', other: 'nxënës' },
    GUARDIAN: { one: 'prind', other: 'prindër' },
  },
})

/** Each organization type's English name, the value the forms send, shown in the current language */
export const ORGANIZATION_TYPE_NAME_LABELS = localized({
  en: { School: 'School', Kindergarten: 'Kindergarten', Academy: 'Academy', 'Training centre': 'Training centre', 'Independent lecturer': 'Independent lecturer', Other: 'Other' } satisfies Record<OrganizationType, string>,
  sq: { School: 'Shkollë', Kindergarten: 'Kopsht', Academy: 'Akademi', 'Training centre': 'Qendër trajnimi', 'Independent lecturer': 'Ligjërues i pavarur', Other: 'Tjetër' },
})
