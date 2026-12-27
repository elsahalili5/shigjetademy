import bcrypt from 'bcrypt'
import type { Prisma } from '@generated/prisma/client.ts'
import { prisma } from '@lib/prisma.ts'
import { deleteAvatarFile, saveAvatarFile } from '@lib/avatar-storage.ts'
import { SALT_ROUNDS, safeUserSelect } from '@lib/constants.ts'
import { HttpError } from '@lib/httpError.ts'
import { generateAccessToken, generateRefreshToken, getRefreshExpiry, hashRefreshToken, REUSE_GRACE_MS, SESSION_MAX_MS, verifyRefreshToken } from '@lib/jwt.ts'
import { getMaintenanceRefusal } from '@lib/maintenance.ts'
import { toSessionUser } from '@lib/session-user.ts'
import type { SessionUser } from '@lib/session-user.ts'
import type {
  AuthTokens,
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginUserInput,
  LoginUserResponse,
  LogoutInput,
  RefreshTokenInput,
  RefreshTokenResponse,
  RegisterUserInput,
  RegisterUserResponse,
  ResendVerificationInput,
  ResetPasswordInput,
  UpdateProfileInput,
  VerifyEmailInput,
} from './auth.types.ts'
import { DEFAULT_LOCALE, EMAIL_NOT_VERIFIED_CODE, RESET_LINK_INVALID_CODE } from '@shigjetademy/shared/auth'
import type { DemoLoginInput, Locale } from '@shigjetademy/shared/auth'
import { DEMO_LOGIN_EMAILS } from '@lib/demo.ts'
import { assertDeliverableEmail, hashToken, isResendTooSoon, sendPasswordReset, sendVerification } from './email-verification.ts'

const MAX_FAILED_ATTEMPTS = 5
const MINUTE_MS = 60 * 1000
const LOCKOUT_DURATION_MS = 15 * MINUTE_MS

// Whole minutes left on a lock, rounded up, so the message never says "0 minutes"
const lockedMessage = (lockedUntil: Date | null) => {
  const minutesLeft = lockedUntil ? Math.max(1, Math.ceil((lockedUntil.getTime() - Date.now()) / MINUTE_MS)) : LOCKOUT_DURATION_MS / MINUTE_MS
  return `Too many failed attempts. Try again in ${minutesLeft} ${minutesLeft === 1 ? 'minute' : 'minutes'}.`
}

type Session = {
  familyId: string
  startedAt: Date
}

type IssueTokensParams = {
  userId: string
  session: Session
  db?: Pick<Prisma.TransactionClient, 'refreshTokens'>
}

const startSession = (): Session => ({ familyId: crypto.randomUUID(), startedAt: new Date() })

const issueTokens = async ({ userId, session, db = prisma }: IssueTokensParams): Promise<AuthTokens> => {
  const expires = getRefreshExpiry({ now: new Date(), sessionStartedAt: session.startedAt })
  const accessToken = generateAccessToken(userId)
  const refreshToken = generateRefreshToken({ userId, expires })

  await db.refreshTokens.create({
    data: { user_id: userId, token: hashRefreshToken(refreshToken), expires, family_id: session.familyId, session_started_at: session.startedAt },
  })

  return { accessToken, refreshToken }
}

// Only expired rows go: a revoked row that has not expired is still needed to detect a replayed token
const deleteExpiredTokens = async () => {
  try {
    await prisma.refreshTokens.deleteMany({ where: { expires: { lt: new Date() } } })
  } catch (error) {
    console.error('Failed to delete expired refresh tokens', error)
  }
}

// One lock per user serializes rotation, logout, reuse revocation and password change, so a revoke can never
// miss a row that a rotation inserts a moment later. The lock is released when the transaction ends.
const withUserLock = <Result>(userId: string, run: (tx: Prisma.TransactionClient) => Promise<Result>) =>
  prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`
    return run(tx)
  })

const revokeFamily = ({ tx, familyId }: { tx: Prisma.TransactionClient; familyId: string }) =>
  tx.refreshTokens.updateMany({ where: { family_id: familyId, revoked: false }, data: { revoked: true, revoked_at: new Date() } })

// A refresh ends in new tokens or in the error to throw; the error is thrown after the commit so a revoke made on the way is kept
type RotationOutcome = { tokens: AuthTokens; error?: undefined } | { error: HttpError; tokens?: undefined }

type UpdateLocaleParams = {
  userId: string
  locale: Locale
}

type UpdateProfileParams = {
  userId: string
  data: UpdateProfileInput
}

type ChangePasswordParams = {
  userId: string
  data: ChangePasswordInput
}

type UploadAvatarParams = {
  userId: string
  mimeType: string
  buffer: Buffer
}

export const AuthService = {
  /**
   * Education providers sign up here, and invited people from their invitation link. Signing up from a live invitation for the same email
   * signs in at once, since the invitation reached that inbox; anyone else gets a confirmation link and can't log in until they open it.
   */
  registerUser: async ({ invite_token: inviteToken, ...data }: RegisterUserInput): Promise<RegisterUserResponse> => {
    const existingUser = await prisma.user.findUnique({ where: { email: data.email }, select: { id: true, status: true } })
    // An account never confirmed proves nothing, so signing up again takes it over; otherwise anyone could hold an address they don't own
    if (existingUser && existingUser.status !== 'PENDING') {
      throw new HttpError(409, 'An account with this email already exists')
    }

    const invitation = inviteToken
      ? await prisma.invitation.findFirst({ where: { token_hash: hashToken(inviteToken), status: 'PENDING', expires_at: { gt: new Date() } }, select: { email: true } })
      : null
    const isInvited = invitation?.email.toLowerCase() === data.email
    if (!isInvited) {
      await assertDeliverableEmail(data.email)
    }

    const account = {
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      password_hash: await bcrypt.hash(data.password, SALT_ROUNDS),
      locale: data.locale ?? DEFAULT_LOCALE,
    }

    if (isInvited) {
      const confirmed = { ...account, status: 'ACTIVE', email_confirmed: true } as const
      const user = existingUser
        ? await prisma.user.update({ where: { id: existingUser.id }, data: confirmed, select: safeUserSelect })
        : await prisma.user.create({ data: confirmed, select: safeUserSelect })
      return { status: 'SIGNED_IN', user: toSessionUser(user), ...(await issueTokens({ userId: user.id, session: startSession() })) }
    }

    const waiting = { ...account, status: 'PENDING' } as const
    const userSelect = { id: true, email: true, first_name: true, locale: true } as const
    const user = existingUser
      ? await prisma.user.update({ where: { id: existingUser.id }, data: waiting, select: userSelect })
      : await prisma.user.create({ data: waiting, select: userSelect })
    try {
      await sendVerification({ user })
    } catch (error) {
      // The account stays waiting; logging in offers to send the link again
      console.error('Failed to send the verification email', error)
    }
    return { status: 'VERIFY_EMAIL', email: user.email }
  },

  /** Opens the emailed link: confirms the account and signs it in. A link works once and for 24 hours. */
  verifyEmail: async ({ token }: VerifyEmailInput): Promise<LoginUserResponse> => {
    const invalid = new HttpError(400, 'This link has expired or was already used. Enter your email below to get a new one.', { code: 'VERIFICATION_LINK_INVALID' })
    const now = new Date()
    const row = await prisma.userTokens.findUnique({ where: { token_hash: hashToken(token) }, select: { id: true, type: true, expires: true, user_id: true } })
    if (!row || row.type !== 'EMAIL_VERIFICATION' || row.expires <= now) {
      throw invalid
    }
    const user = await prisma.$transaction(async (tx) => {
      const claimed = await tx.userTokens.updateMany({ where: { id: row.id, used_at: null }, data: { used_at: now } })
      if (claimed.count === 0) throw invalid
      const pending = await tx.user.updateMany({ where: { id: row.user_id, status: 'PENDING' }, data: { status: 'ACTIVE', email_confirmed: true } })
      if (pending.count === 0) throw invalid
      return tx.user.findUniqueOrThrow({ where: { id: row.user_id }, select: safeUserSelect })
    })
    return { user: toSessionUser(user), ...(await issueTokens({ userId: user.id, session: startSession() })) }
  },

  /** Emails a new link to an account still waiting for one; says nothing either way, so it can't tell who has an account */
  resendVerification: async ({ email }: ResendVerificationInput) => {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, first_name: true, locale: true, status: true } })
    if (!user || user.status !== 'PENDING' || (await isResendTooSoon({ userId: user.id }))) return
    await sendVerification({ user })
  },

  /** Emails a reset link to the account; says nothing either way, so it can't tell who has an account. A disabled account gets nothing. */
  forgotPassword: async ({ email }: ForgotPasswordInput) => {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, first_name: true, locale: true, status: true } })
    if (!user || user.status === 'DISABLED' || (await isResendTooSoon({ userId: user.id, type: 'PASSWORD_RESET' }))) return
    await sendPasswordReset({ user })
  },

  /**
   * Opens the emailed reset link with a new password. The link reached the inbox, so it also confirms a waiting account and lifts a lock.
   * Every other session is logged out, like a password change, and this one is signed in.
   */
  resetPassword: async ({ token, password }: ResetPasswordInput): Promise<LoginUserResponse> => {
    const invalid = new HttpError(400, 'This link has expired or was already used. Ask for a new one below.', { code: RESET_LINK_INVALID_CODE })
    const now = new Date()
    const row = await prisma.userTokens.findUnique({ where: { token_hash: hashToken(token) }, select: { id: true, type: true, expires: true, user_id: true } })
    if (!row || row.type !== 'PASSWORD_RESET' || row.expires <= now) {
      throw invalid
    }
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)
    const user = await withUserLock(row.user_id, async (tx) => {
      const claimed = await tx.userTokens.updateMany({ where: { id: row.id, used_at: null }, data: { used_at: now } })
      if (claimed.count === 0) throw invalid
      const existing = await tx.user.findUniqueOrThrow({ where: { id: row.user_id }, select: { status: true } })
      if (existing.status === 'DISABLED') throw new HttpError(403, 'Account access denied')
      await tx.user.update({
        where: { id: row.user_id },
        data: { password_hash: passwordHash, status: 'ACTIVE', email_confirmed: true, access_failed_count: 0, locked_until: null },
      })
      // Any other link still out stops working: the password it would reset, or the address it would confirm, is settled
      await tx.userTokens.updateMany({ where: { user_id: row.user_id, used_at: null }, data: { used_at: now } })
      await tx.refreshTokens.updateMany({ where: { user_id: row.user_id, revoked: false }, data: { revoked: true, revoked_at: now } })
      await tx.activityLog.create({ data: { actor_id: row.user_id, action: 'PASSWORD_CHANGED', target_user_id: row.user_id } })
      return tx.user.findUniqueOrThrow({ where: { id: row.user_id }, select: safeUserSelect })
    })
    const maintenanceMessage = await getMaintenanceRefusal(user)
    if (maintenanceMessage) {
      throw new HttpError(503, maintenanceMessage)
    }
    return { user: toSessionUser(user), ...(await issueTokens({ userId: user.id, session: startSession() })) }
  },

  loginUser: async ({ email, password }: LoginUserInput): Promise<LoginUserResponse> => {
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      throw new HttpError(401, 'Invalid email or password')
    }

    // A lock that has run out is lifted before the password is checked
    const isLockExpired = user.status === 'LOCKED' && !!user.locked_until && user.locked_until <= new Date()
    if (isLockExpired) {
      await prisma.user.update({ where: { id: user.id }, data: { status: 'ACTIVE', access_failed_count: 0, locked_until: null } })
      user.status = 'ACTIVE'
      user.access_failed_count = 0
    }
    // A waiting account's lock lifts the same way but leaves it waiting
    if (user.status === 'PENDING' && !!user.locked_until && user.locked_until <= new Date()) {
      await prisma.user.update({ where: { id: user.id }, data: { access_failed_count: 0, locked_until: null } })
      user.access_failed_count = 0
      user.locked_until = null
    }

    // A waiting account is never moved to LOCKED, since a lifted lock makes an account ACTIVE; its lock is the time alone
    if (user.status === 'PENDING' && user.locked_until && user.locked_until > new Date()) {
      throw new HttpError(403, lockedMessage(user.locked_until))
    }

    switch (user.status) {
      case 'ACTIVE':
        break
      case 'LOCKED':
        throw new HttpError(403, lockedMessage(user.locked_until))
      // A waiting account checks its password first, so only its owner learns it needs confirming
      case 'PENDING':
        break
      case 'DISABLED':
        throw new HttpError(403, 'Account access denied')
      default: {
        const unhandled: never = user.status
        throw new Error(`Unhandled user status: ${String(unhandled)}`)
      }
    }

    const isMatch = await bcrypt.compare(password, user.password_hash)
    if (!isMatch) {
      if (user.lockout_enabled) {
        const failedCount = user.access_failed_count + 1
        const isLocking = failedCount >= MAX_FAILED_ATTEMPTS
        const lockedUntil = new Date(Date.now() + LOCKOUT_DURATION_MS)

        // A lockout is a system event, so its log entry has no actor
        await prisma.$transaction([
          prisma.user.update({
            where: { id: user.id },
            data: {
              access_failed_count: failedCount,
              status: isLocking && user.status !== 'PENDING' ? 'LOCKED' : user.status,
              locked_until: isLocking ? lockedUntil : null,
            },
          }),
          ...(isLocking ? [prisma.activityLog.create({ data: { action: 'ACCOUNT_LOCKED', target_user_id: user.id } })] : []),
        ])

        if (isLocking) {
          throw new HttpError(403, lockedMessage(lockedUntil))
        }
      }
      throw new HttpError(401, 'Invalid email or password')
    }

    if (user.access_failed_count !== 0) {
      await prisma.user.update({ where: { id: user.id }, data: { access_failed_count: 0 } })
    }

    if (user.status === 'PENDING') {
      throw new HttpError(403, 'Confirm your email first. Open the link we sent you, or send a new one.', { code: EMAIL_NOT_VERIFIED_CODE })
    }

    const safeUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: safeUserSelect })
    const maintenanceMessage = await getMaintenanceRefusal(safeUser)
    if (maintenanceMessage) {
      throw new HttpError(503, maintenanceMessage)
    }
    await deleteExpiredTokens()
    return { user: toSessionUser(safeUser), ...(await issueTokens({ userId: user.id, session: startSession() })) }
  },

  // Each refresh token works once: it is revoked and replaced by a new pair
  refreshAccessToken: async ({ refreshToken }: RefreshTokenInput): Promise<RefreshTokenResponse> => {
    let userId: string
    try {
      userId = verifyRefreshToken(refreshToken)
    } catch {
      throw new HttpError(401, 'Invalid refresh token')
    }

    const outcome = await withUserLock(userId, async (tx): Promise<RotationOutcome> => {
      // Read again under the lock: a logout or a rotation may have run since the token was verified
      const storedToken = await tx.refreshTokens.findUnique({ where: { token: hashRefreshToken(refreshToken) } })
      if (!storedToken || storedToken.user_id !== userId) {
        return { error: new HttpError(401, 'Invalid refresh token') }
      }
      if (storedToken.revoked) {
        // The grace window runs from the fixed revoked_at, so replays never extend it
        const isRace = !!storedToken.revoked_at && Date.now() - storedToken.revoked_at.getTime() <= REUSE_GRACE_MS
        if (!isRace) {
          await revokeFamily({ tx, familyId: storedToken.family_id })
        }
        return { error: new HttpError(401, 'Token revoked') }
      }
      if (storedToken.expires < new Date()) {
        return { error: new HttpError(401, 'Refresh token expired') }
      }

      const user = await tx.user.findUnique({ where: { id: userId } })
      if (!user) {
        return { error: new HttpError(401, 'User not found') }
      }
      if (user.status !== 'ACTIVE') {
        return { error: new HttpError(403, 'Account not allowed to refresh token') }
      }

      if (Date.now() > storedToken.session_started_at.getTime() + SESSION_MAX_MS) {
        await revokeFamily({ tx, familyId: storedToken.family_id })
        return { error: new HttpError(401, 'Session expired') }
      }

      // The flip and the new row commit together, so a failed insert leaves the old token usable
      await tx.refreshTokens.update({ where: { id: storedToken.id }, data: { revoked: true, revoked_at: new Date() } })
      const tokens = await issueTokens({
        userId: user.id,
        session: { familyId: storedToken.family_id, startedAt: storedToken.session_started_at },
        db: tx,
      })
      return { tokens }
    })

    if (outcome.error) throw outcome.error
    return outcome.tokens
  },

  // The family is always revoked, even for a token that was already rotated: its live sibling must die too
  logoutUser: async ({ refreshToken }: LogoutInput) => {
    const tokenRecord = await prisma.refreshTokens.findUnique({ where: { token: hashRefreshToken(refreshToken) } })
    if (!tokenRecord) {
      throw new HttpError(401, 'Invalid token')
    }

    await withUserLock(tokenRecord.user_id, (tx) => revokeFamily({ tx, familyId: tokenRecord.family_id }))
    return { message: tokenRecord.revoked ? 'Already logged out' : 'Logged out successfully' }
  },

  getCurrentUser: async (userId: string): Promise<SessionUser> => {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: safeUserSelect })
    if (!user) {
      throw new HttpError(404, 'User not found')
    }
    return toSessionUser(user)
  },

  updateProfile: async ({ userId, data }: UpdateProfileParams): Promise<SessionUser> => {
    const emailOwner = await prisma.user.findUnique({ where: { email: data.email } })
    if (emailOwner && emailOwner.id !== userId) {
      throw new HttpError(409, 'Another account already uses this email')
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { first_name: data.first_name, last_name: data.last_name, email: data.email },
      select: safeUserSelect,
    })
    return toSessionUser(user)
  },

  // A new password logs out every other device: all refresh tokens are revoked and this one gets a fresh pair
  changePassword: async ({ userId, data }: ChangePasswordParams): Promise<AuthTokens> => {
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      throw new HttpError(404, 'User not found')
    }

    const isMatch = await bcrypt.compare(data.current_password, user.password_hash)
    if (!isMatch) {
      throw new HttpError(400, 'Your current password isn’t right')
    }
    if (data.current_password === data.new_password) {
      throw new HttpError(400, 'Choose a password you haven’t used here')
    }

    const passwordHash = await bcrypt.hash(data.new_password, SALT_ROUNDS)
    await withUserLock(userId, async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { password_hash: passwordHash } })
      await tx.refreshTokens.updateMany({ where: { user_id: userId, revoked: false }, data: { revoked: true, revoked_at: new Date() } })
      await tx.activityLog.create({ data: { actor_id: userId, action: 'PASSWORD_CHANGED', target_user_id: userId } })
    })

    return issueTokens({ userId, session: startSession() })
  },

  // Replacing a photo removes the old file only once the DB points at the new one, so a failed update never
  // deletes a file the record still references and never orphans the just-saved file
  uploadAvatar: async ({ userId, mimeType, buffer }: UploadAvatarParams): Promise<SessionUser> => {
    const existing = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { avatar_url: true } })
    const avatarUrl = await saveAvatarFile({ userId, mimeType, buffer })

    const user = await prisma.user.update({ where: { id: userId }, data: { avatar_url: avatarUrl }, select: safeUserSelect })
    await deleteAvatarFile(existing.avatar_url)
    return toSessionUser(user)
  },

  /** Signs a visitor in to the demo school as the role they picked; the demo login can look at everything and change nothing */
  demoLogin: async ({ role }: DemoLoginInput): Promise<LoginUserResponse> => {
    const user = await prisma.user.findFirst({ where: { email: DEMO_LOGIN_EMAILS[role], is_demo: true, status: 'ACTIVE' }, select: safeUserSelect })
    if (!user) throw new HttpError(404, 'The demo isn’t available right now.')
    return { user: toSessionUser(user), ...(await issueTokens({ userId: user.id, session: startSession() })) }
  },

  /** Saves the language the person reads the app in, so their emails come in it too */
  updateLocale: async ({ userId, locale }: UpdateLocaleParams): Promise<SessionUser> => {
    const user = await prisma.user.update({ where: { id: userId }, data: { locale }, select: safeUserSelect })
    return toSessionUser(user)
  },

  removeAvatar: async (userId: string): Promise<SessionUser> => {
    const existing = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { avatar_url: true } })

    const user = await prisma.user.update({ where: { id: userId }, data: { avatar_url: null }, select: safeUserSelect })
    await deleteAvatarFile(existing.avatar_url)
    return toSessionUser(user)
  },
}
