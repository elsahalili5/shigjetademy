// One-time emailed links: the one that proves a new account owns its email (24 hours) and the one that resets a forgotten
// password (1 hour). Only a link's sha256 hash is stored, it works once, and asking again replaces any link of that kind
// still out, so only the newest email works.
import { createHash, randomBytes } from 'node:crypto'
import type { Prisma } from '@generated/prisma/client.ts'
import { checkEmailDomain } from '@lib/email-domain.ts'
import { refuseField } from '@lib/httpError.ts'
import { sendPasswordResetEmail, sendVerificationEmail } from '@lib/mailer.ts'
import { prisma } from '@lib/prisma.ts'
import type { Locale } from '@shigjetademy/shared/auth'

const HOUR_MS = 60 * 60 * 1000
const VERIFICATION_VALID_MS = 24 * HOUR_MS
const PASSWORD_RESET_VALID_MS = HOUR_MS
/** A new email at most this often per account, so the resend button can't flood an inbox */
export const RESEND_WAIT_MS = 60 * 1000
const TOKEN_BYTES = 32

export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

type OneTimeLinkType = 'EMAIL_VERIFICATION' | 'PASSWORD_RESET'

const appUrl = () => {
  const configured = process.env.APP_URL?.trim()
  if (configured) return configured.replace(/\/+$/, '')
  if (process.env.NODE_ENV === 'production') throw new Error('APP_URL must be set in production')
  return 'http://localhost:5173'
}

/** Refuses an address whose domain can't receive mail, or a throwaway inbox, under the email field */
export const assertDeliverableEmail = async (email: string) => {
  const check = await checkEmailDomain(email)
  switch (check.result) {
    case 'OK':
      return
    case 'DISPOSABLE':
      throw refuseField({ field: 'email', status: 400, message: 'Use a permanent email address, not a temporary inbox.' })
    case 'NO_MAIL':
      throw refuseField({ field: 'email', status: 400, message: 'This email address can’t receive mail. Check it for typos.' })
    case 'TYPO':
      throw refuseField({ field: 'email', status: 400, message: `Check the spelling. Did you mean ${check.suggestion}?` })
    default: {
      const unhandled: never = check
      throw new Error(`Unhandled email check: ${String(unhandled)}`)
    }
  }
}

type SendLinkParams = {
  user: { id: string; email: string; first_name: string; locale: Locale }
  db?: Prisma.TransactionClient | typeof prisma
}

type IssueLinkParams = SendLinkParams & { type: OneTimeLinkType; validMs: number }

/** Retires any link of this kind still out and stores a new one; returns the raw token for the email */
const issueLink = async ({ user, db = prisma, type, validMs }: IssueLinkParams) => {
  const token = randomBytes(TOKEN_BYTES).toString('base64url')
  const now = new Date()
  await db.userTokens.updateMany({ where: { user_id: user.id, type, used_at: null }, data: { used_at: now } })
  await db.userTokens.create({ data: { user_id: user.id, type, token_hash: hashToken(token), expires: new Date(now.getTime() + validMs) } })
  return token
}

/** Retires any confirmation link still out and emails a new one */
export const sendVerification = async ({ user, db }: SendLinkParams) => {
  const token = await issueLink({ user, db, type: 'EMAIL_VERIFICATION', validMs: VERIFICATION_VALID_MS })
  await sendVerificationEmail({ to: user.email, locale: user.locale, firstName: user.first_name, link: `${appUrl()}/verify-email?token=${encodeURIComponent(token)}` })
}

/** Retires any reset link still out and emails a new one, good for an hour */
export const sendPasswordReset = async ({ user, db }: SendLinkParams) => {
  const token = await issueLink({ user, db, type: 'PASSWORD_RESET', validMs: PASSWORD_RESET_VALID_MS })
  await sendPasswordResetEmail({ to: user.email, locale: user.locale, firstName: user.first_name, link: `${appUrl()}/reset-password?token=${encodeURIComponent(token)}` })
}

type IsResendTooSoonParams = {
  userId: string
  type?: OneTimeLinkType
}

/** Whether the account was sent a link of this kind too recently for another */
export const isResendTooSoon = async ({ userId, type = 'EMAIL_VERIFICATION' }: IsResendTooSoonParams) => {
  const latest = await prisma.userTokens.findFirst({ where: { user_id: userId, type }, orderBy: { created_at: 'desc' }, select: { created_at: true } })
  return !!latest && Date.now() - latest.created_at.getTime() < RESEND_WAIT_MS
}
