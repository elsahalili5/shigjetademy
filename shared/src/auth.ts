// The sign-up and login forms and the auth endpoints share these schemas and response shapes.
import { z } from 'zod'
import type { OrganizationStatus, OrganizationTypeValue } from './organization.ts'
import type { OrganizationSettings } from './organization-settings.ts'

export const ROLES = {
  PLATFORM_ADMIN: 'PLATFORM_ADMIN',
} as const

export type RoleType = (typeof ROLES)[keyof typeof ROLES]

export const MEMBER_ROLES = ['OWNER', 'ADMIN', 'LECTURER', 'STUDENT', 'GUARDIAN'] as const

export type MemberRole = (typeof MEMBER_ROLES)[number]

/** What a School Admin may do; the owner always has all of them */
export const PERMISSIONS = [
  'MANAGE_STUDENTS',
  'MANAGE_LECTURERS',
  'MANAGE_GUARDIANS',
  'MANAGE_COURSES',
  'MANAGE_SCHEDULES',
  'MANAGE_ATTENDANCE',
  'MANAGE_GRADES',
  'MANAGE_MATERIALS',
  'MANAGE_TESTS',
  'VIEW_PERFORMANCE',
  'VIEW_REPORTS',
  'MANAGE_ACADEMIC_PERIODS',
  'MANAGE_PAYMENTS',
] as const

export type Permission = (typeof PERMISSIONS)[number]

/** The languages the app and its emails come in */
export const LOCALES = ['en', 'sq'] as const

export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'en'

const localeSchema = z.enum(LOCALES)

/** The demo school's logins anyone can open from the website; they can look at everything and change nothing */
export const DEMO_ROLES = ['owner', 'lecturer', 'student', 'guardian'] as const

export type DemoRole = (typeof DEMO_ROLES)[number]

export const DEMO_EMAIL_DOMAIN = 'demo.shigjetademy.com'

/** The refusal a demo login gets for anything that would change data */
export const DEMO_READ_ONLY_CODE = 'DEMO_READ_ONLY'

export const demoLoginSchema = z.object({
  role: z.enum(DEMO_ROLES),
})

const NAME_MAX = 80
// bcrypt only reads the first 72 bytes; letters like ë take two
const PASSWORD_MAX_BYTES = 72

const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .refine((value) => new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES, 'This password is too long. Use a shorter one.')

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email('Enter an email address like name@school.org.'))

/** A first or last name; the message says which one is missing */
export const nameSchema = (requiredMessage: string) => z.string().trim().min(1, requiredMessage).max(NAME_MAX)

export const userRegisterSchema = z.object({
  first_name: nameSchema('Enter your first name.'),
  last_name: nameSchema('Enter your last name.'),
  email: emailSchema,
  password: passwordSchema,
  /** The invitation link the person signs up from: it was emailed to them, so their address needs no separate confirmation */
  invite_token: z.string().min(1).max(200).optional(),
  /** The language the person was reading the site in, so their emails come in it */
  locale: localeSchema.optional(),
})

export const verifyEmailSchema = z.object({
  token: z.string().min(1).max(200),
})

export const resendVerificationSchema = z.object({
  email: emailSchema,
})

export const forgotPasswordSchema = z.object({
  email: emailSchema,
})

export const resetPasswordSchema = z.object({
  token: z.string().min(1).max(200),
  password: passwordSchema,
})

export const userLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(72),
})

export const updateProfileSchema = z.object({
  first_name: nameSchema('Enter your first name.'),
  last_name: nameSchema('Enter your last name.'),
  email: emailSchema,
})

export const updateLocaleSchema = z.object({
  locale: localeSchema,
})

export const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Enter your current password.').max(72),
  new_password: passwordSchema,
})

export const refreshTokenSchema = z.object({
  refreshToken: z.string().trim().min(1, 'Refresh token required'),
})

export const logoutSchema = z.object({
  refreshToken: z.string().trim().min(10, 'Invalid refresh token'),
})

export type RegisterUserInput = z.infer<typeof userRegisterSchema>
export type LoginUserInput = z.infer<typeof userLoginSchema>
export type DemoLoginInput = z.infer<typeof demoLoginSchema>
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
export type UpdateLocaleInput = z.infer<typeof updateLocaleSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>
export type LogoutInput = z.infer<typeof logoutSchema>

export type AuthTokens = {
  accessToken: string
  refreshToken: string
}

/** The signed-in user as the API sends it (dates as ISO strings) */
export type AuthUser = {
  id: string
  first_name: string
  last_name: string
  email: string
  status: 'PENDING' | 'ACTIVE' | 'LOCKED' | 'DISABLED'
  email_confirmed: boolean
  avatar_url: string | null
  locale: Locale
  /** A demo school login: everything shows, nothing saves */
  is_demo: boolean
  created_at: string
  user_roles: { role: { name: string } }[]
  memberships: {
    id: string
    role: MemberRole
    permissions: Permission[]
    /** The organization with its settings, or their defaults when the owner hasn't saved any */
    organization: { id: string; name: string; type: OrganizationTypeValue; status: OrganizationStatus } & OrganizationSettings
  }[]
}

export type LoginUserResponse = AuthTokens & { user: AuthUser }

/** Signed in straight away when signing up from an invitation; otherwise the account waits until the emailed link is opened */
export type RegisterUserResponse = ({ status: 'SIGNED_IN' } & LoginUserResponse) | { status: 'VERIFY_EMAIL'; email: string }

export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>
export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>

/** The login refusal for an account whose email isn't confirmed yet, so the form can offer to send the link again */
export const EMAIL_NOT_VERIFIED_CODE = 'EMAIL_NOT_VERIFIED'

/** The error code when a password reset link has expired or was already used */
export const RESET_LINK_INVALID_CODE = 'RESET_LINK_INVALID'

export type RefreshTokenResponse = AuthTokens

/** The profile avatar upload: same limits enforced client-side (for a fast error) and server-side (for real) */
export const ALLOWED_AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024

/** What a permission check needs to know about someone's place in an organization */
export type PermissionMembership = { role: MemberRole; permissions: Permission[] }

type HasOrganizationPermissionParams = {
  membership: PermissionMembership
  permission: Permission
}

/** The owner always may; a school admin only with the permission in that organization; nobody else */
export const hasOrganizationPermission = ({ membership, permission }: HasOrganizationPermissionParams) =>
  membership.role === 'OWNER' || (membership.role === 'ADMIN' && membership.permissions.includes(permission))
