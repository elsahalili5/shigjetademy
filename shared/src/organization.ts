// The create-organization form and the endpoint that stores it share this schema.
import { z } from 'zod'
import { emailSchema, PERMISSIONS } from './auth.ts'
import type { ActivityEntry } from './activity.ts'
import type { MemberRole, Permission } from './auth.ts'
import type { TimeZone } from './organization-settings.ts'

export const ORGANIZATION_TYPES = ['School', 'Kindergarten', 'Academy', 'Training centre', 'Independent lecturer', 'Other'] as const

export type OrganizationType = (typeof ORGANIZATION_TYPES)[number]

export const STUDENT_COUNTS = ['Under 50 students', '50–250 students', '250–1,000 students', 'Over 1,000 students'] as const

export const CURRENCIES = ['EUR', 'ALL', 'MKD', 'CHF', 'GBP', 'USD'] as const

export type Currency = (typeof CURRENCIES)[number]

/** Countries an organization can register in, each with the currency it bills in and the time zone it starts with */
export const COUNTRIES = [
  { code: 'XK', currency: 'EUR', time_zone: 'Europe/Belgrade' },
  { code: 'AL', currency: 'ALL', time_zone: 'Europe/Tirane' },
  { code: 'MK', currency: 'MKD', time_zone: 'Europe/Skopje' },
  { code: 'ME', currency: 'EUR', time_zone: 'Europe/Podgorica' },
  { code: 'DE', currency: 'EUR', time_zone: 'Europe/Berlin' },
  { code: 'AT', currency: 'EUR', time_zone: 'Europe/Vienna' },
  { code: 'CH', currency: 'CHF', time_zone: 'Europe/Zurich' },
  { code: 'IT', currency: 'EUR', time_zone: 'Europe/Rome' },
  { code: 'GB', currency: 'GBP', time_zone: 'Europe/London' },
  { code: 'US', currency: 'USD', time_zone: 'America/New_York' },
] as const satisfies ReadonlyArray<{ code: string; currency: Currency; time_zone: TimeZone }>

export type CountryCode = (typeof COUNTRIES)[number]['code']

const COUNTRY_CODES = COUNTRIES.map((country) => country.code)

export const ORGANIZATION_NAME_MAX = 80

/** Public or private. A public organization is never suspended or restricted over unpaid invoices, for anyone in it. */
export const ORGANIZATION_SECTORS = ['PUBLIC', 'PRIVATE'] as const

export type OrganizationSector = (typeof ORGANIZATION_SECTORS)[number]

export const createOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter your organization’s name.')
    .max(ORGANIZATION_NAME_MAX, `Keep the name under ${ORGANIZATION_NAME_MAX} characters.`),
  type: z.enum(ORGANIZATION_TYPES, 'Choose what kind of organization you run.'),
  country: z.enum(COUNTRY_CODES, 'Choose a country.'),
  currency: z.enum(CURRENCIES, 'Choose a currency.'),
  size: z.enum(STUDENT_COUNTS).optional(),
  /** Private when left out, as before sectors existed; the app's forms always ask */
  sector: z.enum(ORGANIZATION_SECTORS, 'Choose public or private.').optional(),
})

export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>

/** The sign-up form asks public or private outright, so no public school is left private by an unanswered question */
export const createOrganizationFormSchema = createOrganizationSchema.extend({
  sector: z.enum(ORGANIZATION_SECTORS, 'Choose public or private.'),
})

export type CreateOrganizationFormInput = z.infer<typeof createOrganizationFormSchema>

export const getDefaultCurrency = (country: CountryCode): Currency =>
  COUNTRIES.find((entry) => entry.code === country)?.currency ?? 'EUR'

// ─── Platform admin: clients and statistics (JSON shapes, dates as ISO strings) ───

export type OrganizationStatus = 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED'

export type OrganizationTypeValue = 'SCHOOL' | 'KINDERGARTEN' | 'ACADEMY' | 'TRAINING_CENTRE' | 'INDEPENDENT_LECTURER' | 'OTHER'

export type MemberCounts = Record<MemberRole, number>

export type ClientOrganization = {
  id: string
  name: string
  type: OrganizationTypeValue
  sector: OrganizationSector
  country: string
  status: OrganizationStatus
  created_at: string
  owner: { id: string; first_name: string; last_name: string; email: string } | null
  member_counts: MemberCounts
}

export type PlatformStats = {
  organizations: { total: number; active: number; suspended: number }
  new_organizations_this_month: number
  users_total: number
  members_by_role: MemberCounts
  /** New organizations per week, oldest first, the current week last */
  organizations_per_week: { week_start: string; count: number }[]
  organizations_by_type: { type: OrganizationTypeValue; count: number }[]
  /** Shigjetademy's commission, in each currency it was earned in */
  commission: { total: CommissionAmount[]; this_month: CommissionAmount[] }
  needs_attention: NeedsAttention
}

export type CommissionAmount = { currency: string; fee_minor: number }

/** How far back failed payments and refunds are shown on the platform Overview */
export const NEEDS_ATTENTION_DAYS = 30

/** What the platform admin may want to act on: people stuck before their school exists, and money that didn't move */
export type NeedsAttention = {
  /** Confirmed their email but never created or joined a school; the newest few by name */
  unfinished_setup: { count: number; people: { id: string; name: string; email: string; signed_up_at: string }[] }
  /** Signed up and never confirmed their email; removed by themselves after a week */
  unconfirmed_accounts: number
  failed_payments: { count: number; items: FailedMoneyMovement[] }
  failed_refunds: { count: number; items: FailedMoneyMovement[] }
}

export type FailedMoneyMovement = { id: string; organization_name: string; amount_minor: number; currency: string; reason: string | null; at: string }

export type ClientOrganizationDetail = Omit<ClientOrganization, 'owner'> & {
  currency: string
  size: string | null
  members: {
    membership_id: string
    id: string
    first_name: string
    last_name: string
    email: string
    avatar_url: string | null
    role: MemberRole
    joined_at: string
  }[]
  pending_invitations: { id: string; email: string; role: MemberRole; created_at: string; expires_at: string }[]
}

/** The platform admin only suspends and restores; deactivation is the owner's call */
export const updateOrganizationStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED'], { error: 'Choose active or suspended.' }),
})

export type UpdateOrganizationStatusInput = z.infer<typeof updateOrganizationStatusSchema>

export const OWNER_MESSAGE_SUBJECT_MAX_LENGTH = 150

export const OWNER_MESSAGE_MAX_LENGTH = 5000

/** What the platform admin writes to a school's owner; it arrives by email and in their bell */
export const messageOwnerSchema = z.object({
  subject: z.string().trim().min(1, 'Write a subject.').max(OWNER_MESSAGE_SUBJECT_MAX_LENGTH, `Keep the subject under ${OWNER_MESSAGE_SUBJECT_MAX_LENGTH} characters.`),
  message: z.string().trim().min(1, 'Write a message.').max(OWNER_MESSAGE_MAX_LENGTH, `Keep the message under ${OWNER_MESSAGE_MAX_LENGTH} characters.`),
})

export type MessageOwnerInput = z.infer<typeof messageOwnerSchema>

/** How many sent messages the platform admin's Messages page lists */
export const OWNER_MESSAGES_LIST_LIMIT = 50

/** One message the platform admin sent to a school's owner, newest first; the message itself went by email, so the list keeps its subject */
export type SentOwnerMessage = {
  id: string
  subject: string
  sent_at: string
  organization: { id: string; name: string } | null
  owner: { name: string; email: string } | null
  sent_by: string | null
}

/** Who the message went to, so the admin sees it arrived */
export type MessageOwnerResult = { sent_to: { name: string; email: string } }

/** Someone with access to an organization, as its owner sees them on the Members page */
export type OrganizationMember = {
  membership_id: string
  id: string
  first_name: string
  last_name: string
  email: string
  avatar_url: string | null
  role: MemberRole
  permissions: Permission[]
  joined_at: string
}

export type OrganizationInvitation = {
  id: string
  email: string
  role: MemberRole
  permissions: Permission[]
  created_at: string
  expires_at: string
}

const memberPermissionsSchema = z.array(z.enum(PERMISSIONS)).min(1, 'Choose at least one thing they can manage.')

/** What the owner can change about a school admin: what they may do; only the person changes their own name */
export const updateMemberSchema = z.object({
  permissions: memberPermissionsSchema,
})

export type UpdateMemberInput = z.infer<typeof updateMemberSchema>

/** Who the owner invites as a School Admin and what they may do */
export const inviteMemberSchema = z.object({
  email: emailSchema,
  permissions: memberPermissionsSchema,
})

export type InviteMemberInput = z.infer<typeof inviteMemberSchema>

/** An open School Admin invitation on the owner's Overview */
export type OverviewInvitation = {
  id: string
  email: string
  expires_at: string
  is_expiring_soon: boolean
}

/** The owner's Overview: real counts, open admin invitations (soonest to expire first), the latest activity and two growth charts */
export type OrganizationOverview = {
  counts: { members: number; admins: number; pending_invitations: number }
  pending_invitations: OverviewInvitation[]
  activity: ActivityEntry[]
  members_by_role: MemberCounts
  /** Members who joined per week, oldest first, the current week last */
  members_per_week: { week_start: string; count: number }[]
}

// ─── Organization profile ───

/** Optional text a form sends as '' when left empty; the server stores empty as null */
export const optionalText = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters.`)

/**
 * What the owner can change on the organization profile. Status, join date and public or private are not theirs to change: a public school can't be
 * suspended over payments, so only the platform admin decides it. Addresses live on locations.
 */
export const updateOrganizationProfileSchema = createOrganizationSchema.omit({ sector: true }).extend({
  email: z.union([z.literal(''), z.email('Enter an email address like hello@school.org.')]),
  phone: optionalText(40),
  website: z.union([z.literal(''), z.url({ protocol: /^https?$/, error: 'Enter a full web address, like https://school.org.' })]),
})

export type UpdateOrganizationProfileInput = z.infer<typeof updateOrganizationProfileSchema>

/** The platform admin's change of a client between public and private */
export const updateOrganizationSectorSchema = z.object({
  sector: z.enum(ORGANIZATION_SECTORS, 'Choose public or private.'),
})

export type UpdateOrganizationSectorInput = z.infer<typeof updateOrganizationSectorSchema>

export type OrganizationProfile = {
  id: string
  name: string
  type: OrganizationTypeValue
  sector: OrganizationSector
  country: string
  currency: string
  size: string | null
  email: string | null
  phone: string | null
  website: string | null
  status: OrganizationStatus
  created_at: string
}
