import nodemailer from 'nodemailer'
import type { MemberRole } from '@shigjetademy/shared/auth'
import { INVITED_ROLE_PHRASES } from '@shigjetademy/shared/invitations'

/** One email as it leaves the app; a transport delivers it */
export type OutgoingEmail = {
  from: { name: string; address: string }
  to: string
  replyTo: string
  subject: string
  text: string
  html: string
}

export type MailTransport = (email: OutgoingEmail) => Promise<void>

const DEFAULT_MAIL_FROM = 'no-reply@shigjetademy.local'

const SENDER_NAME = 'Shigjetademy'

/** Well under a request's patience, so a stuck mail server fails the send instead of hanging it */
const SMTP_TIMEOUT_MS = 10_000

/**
 * SMTP from SMTP_* (Mailpit in development). Without SMTP_HOST, development and tests log the email instead,
 * and production refuses to send, so a link is never printed to production logs.
 */
export const createSmtpTransport = (): MailTransport => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = process.env
  if (!SMTP_HOST) {
    if (process.env.NODE_ENV === 'production') {
      return async () => {
        throw new Error('SMTP_HOST must be set in production')
      }
    }
    return async (email) => {
      console.info(`[mailer] SMTP_HOST is not set, so this email was not sent. To: ${email.to}. Subject: ${email.subject}\n${email.text}`)
    }
  }
  const smtp = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 1025),
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD ?? '' } : undefined,
    connectionTimeout: SMTP_TIMEOUT_MS,
    greetingTimeout: SMTP_TIMEOUT_MS,
    socketTimeout: SMTP_TIMEOUT_MS,
  })
  return async (email) => {
    await smtp.sendMail(email)
  }
}

let transport: MailTransport | null = null

/** Replaces how emails are delivered; tests install a fake that records them */
export const setMailTransport = (next: MailTransport) => {
  transport = next
}

const deliver = (email: OutgoingEmail) => {
  transport ??= createSmtpTransport()
  return transport(email)
}

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as const

const isEscapedCharacter = (character: string): character is keyof typeof HTML_ESCAPES => character in HTML_ESCAPES

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => (isEscapedCharacter(character) ? HTML_ESCAPES[character] : character))

export type InvitationEmail = {
  to: string
  inviterName: string
  inviterEmail: string
  organizationName: string
  role: MemberRole
  expiresAt: Date
  /** The organization's IANA time zone, so the expiry reads as its local day */
  timeZone: string
  link: string
}

export const sendInvitationEmail = ({ to, inviterName, inviterEmail, organizationName, role, expiresAt, timeZone, link }: InvitationEmail) => {
  const expiry = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone }).format(expiresAt)
  const invitedLine = `${inviterName} invited you to join ${organizationName} on Shigjetademy ${INVITED_ROLE_PHRASES[role]}.`
  const expiryLine = `This invitation works until ${expiry}.`
  const text = [invitedLine, '', `Accept the invitation: ${link}`, '', expiryLine, 'If you weren’t expecting it, you can ignore this email.'].join('\n')
  const html = `<!doctype html>
<html lang="en">
  <body style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2937">
    <p>${escapeHtml(invitedLine)}</p>
    <p><a href="${escapeHtml(link)}" style="display: inline-block; padding: 12px 20px; background: #1f2937; color: #ffffff; text-decoration: none; border-radius: 6px">Accept invitation</a></p>
    <p>Or open this link: <a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p>
    <p>${escapeHtml(expiryLine)} If you weren’t expecting it, you can ignore this email.</p>
  </body>
</html>`
  return deliver({
    from: { name: `${inviterName} via ${SENDER_NAME}`, address: process.env.MAIL_FROM || DEFAULT_MAIL_FROM },
    to,
    replyTo: inviterEmail,
    subject: `You’re invited to join ${organizationName}`,
    text,
    html,
  })
}

export type PaymentReminderEmail = {
  to: string
  /** First name of the person written to: the parent, or the student when no parent has an email */
  recipientFirstName: string
  /** First name of the student the invoice is for */
  studentFirstName: string
  /** True when writing to the student about their own invoice */
  isToStudent: boolean
  organizationName: string
  /** Where replies go: the organization's own address when it has one */
  replyTo: string
  description: string
  /** The amount already formatted, like €45.00 */
  amount: string
  /** The due date already formatted in the organization's style, like 17 November 2026 */
  dueDate: string
  kind: 'BEFORE_DUE' | 'OVERDUE'
  /** For an overdue invoice of a private school: the day the student's access would pause, formatted; null for a public school, which never pauses anyone */
  pauseDate: string | null
  link: string
}

/** A reminder that an invoice falls due soon, or is overdue; one per invoice and stage */
export const sendPaymentReminderEmail = ({ to, recipientFirstName, studentFirstName, isToStudent, organizationName, replyTo, description, amount, dueDate, kind, pauseDate, link }: PaymentReminderEmail) => {
  const whose = isToStudent ? 'your' : `${studentFirstName}’s`
  const whoseAtStart = isToStudent ? 'Your' : `${studentFirstName}’s`
  const isOverdue = kind === 'OVERDUE'
  const subject = isOverdue ? `Overdue payment for ${organizationName}: ${amount}` : `Payment due on ${dueDate}: ${amount}`
  const lead = isOverdue
    ? `${whoseAtStart} payment to ${organizationName} was due on ${dueDate} and is still unpaid.`
    : `${whoseAtStart} payment to ${organizationName} is due on ${dueDate}.`
  const pauseLine = isOverdue && pauseDate ? `If it is still unpaid on ${pauseDate}, ${whose} learning access pauses until it is paid. Grades, work and attendance are all kept.` : null
  const closing = isOverdue ? 'If you have already paid, you can ignore this email.' : 'You can pay online any time before then.'
  const text = [`Hello ${recipientFirstName},`, '', lead, `${description}: ${amount}`, ...(pauseLine ? ['', pauseLine] : []), '', `Pay online: ${link}`, '', closing].join('\n')
  const html = `<!doctype html>
<html lang="en">
  <body style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2937">
    <p>Hello ${escapeHtml(recipientFirstName)},</p>
    <p>${escapeHtml(lead)}</p>
    <p><strong>${escapeHtml(description)}</strong>: ${escapeHtml(amount)}</p>
    ${pauseLine ? `<p>${escapeHtml(pauseLine)}</p>` : ''}
    <p><a href="${escapeHtml(link)}" style="display: inline-block; padding: 12px 20px; background: #1f2937; color: #ffffff; text-decoration: none; border-radius: 6px">Pay now</a></p>
    <p>Or open this link: <a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p>
    <p>${escapeHtml(closing)}</p>
  </body>
</html>`
  return deliver({ from: { name: `${organizationName} via ${SENDER_NAME}`, address: process.env.MAIL_FROM || DEFAULT_MAIL_FROM }, to, replyTo, subject, text, html })
}

export type VerificationEmail = {
  to: string
  firstName: string
  link: string
}

/** The link that confirms a new account's email; the account can't log in until it is opened */
export const sendVerificationEmail = ({ to, firstName, link }: VerificationEmail) => {
  const greeting = `Hi ${firstName},`
  const body = 'Confirm your email to finish creating your Shigjetademy account.'
  const expiry = 'The link works for 24 hours. If you didn’t sign up, you can ignore this email.'
  const text = [greeting, '', body, '', `Confirm your email: ${link}`, '', expiry].join('\n')
  const html = `<!doctype html>
<html lang="en">
  <body style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2937">
    <p>${escapeHtml(greeting)}</p>
    <p>${escapeHtml(body)}</p>
    <p><a href="${escapeHtml(link)}" style="display: inline-block; padding: 12px 20px; background: #1f2937; color: #ffffff; text-decoration: none; border-radius: 6px">Confirm email</a></p>
    <p>Or open this link: <a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p>
    <p>${escapeHtml(expiry)}</p>
  </body>
</html>`
  const address = process.env.MAIL_FROM || DEFAULT_MAIL_FROM
  return deliver({ from: { name: SENDER_NAME, address }, to, replyTo: address, subject: 'Confirm your email for Shigjetademy', text, html })
}

export type PasswordResetEmail = {
  to: string
  firstName: string
  link: string
}

/** The link that lets someone who forgot their password choose a new one */
export const sendPasswordResetEmail = ({ to, firstName, link }: PasswordResetEmail) => {
  const greeting = `Hi ${firstName},`
  const body = 'Someone asked to reset the password for your Shigjetademy account. Choose a new one with the link below.'
  const expiry = 'The link works for 1 hour. If you didn’t ask for this, ignore this email and your password stays the same.'
  const text = [greeting, '', body, '', `Reset your password: ${link}`, '', expiry].join('\n')
  const html = `<!doctype html>
<html lang="en">
  <body style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2937">
    <p>${escapeHtml(greeting)}</p>
    <p>${escapeHtml(body)}</p>
    <p><a href="${escapeHtml(link)}" style="display: inline-block; padding: 12px 20px; background: #1f2937; color: #ffffff; text-decoration: none; border-radius: 6px">Reset password</a></p>
    <p>Or open this link: <a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p>
    <p>${escapeHtml(expiry)}</p>
  </body>
</html>`
  const address = process.env.MAIL_FROM || DEFAULT_MAIL_FROM
  return deliver({ from: { name: SENDER_NAME, address }, to, replyTo: address, subject: 'Reset your Shigjetademy password', text, html })
}

export type AbsenceAlertEmail = {
  to: string
  guardianFirstName: string
  studentFirstName: string
  organizationName: string
  /** Where replies go: the organization's own address when it has one */
  replyTo: string
  /** The group and its course, like "Group A · English B2" */
  lesson: string
  /** The lesson's day already formatted, like Thursday 24 December 2026 */
  day: string
  /** The lesson's start, like 17:00 */
  time: string
  link: string
}

/** Tells a parent their child was marked absent from a lesson; one per absence */
export const sendAbsenceAlertEmail = ({ to, guardianFirstName, studentFirstName, organizationName, replyTo, lesson, day, time, link }: AbsenceAlertEmail) => {
  const lead = `${studentFirstName} was marked absent from ${lesson} on ${day} at ${time}.`
  const closing = `If you weren’t expecting this, reply to this email to reach ${organizationName}.`
  const text = [`Hello ${guardianFirstName},`, '', lead, '', `See ${studentFirstName}’s attendance: ${link}`, '', closing].join('\n')
  const html = `<!doctype html>
<html lang="en">
  <body style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2937">
    <p>Hello ${escapeHtml(guardianFirstName)},</p>
    <p>${escapeHtml(lead)}</p>
    <p><a href="${escapeHtml(link)}" style="display: inline-block; padding: 12px 20px; background: #1f2937; color: #ffffff; text-decoration: none; border-radius: 6px">See attendance</a></p>
    <p>Or open this link: <a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p>
    <p>${escapeHtml(closing)}</p>
  </body>
</html>`
  return deliver({ from: { name: `${organizationName} via ${SENDER_NAME}`, address: process.env.MAIL_FROM || DEFAULT_MAIL_FROM }, to, replyTo, subject: `${studentFirstName} was absent: ${lesson}`, text, html })
}
