import nodemailer from 'nodemailer'
import type { Locale, MemberRole } from '@shigjetademy/shared/auth'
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

/** How dates in an email are written for its reader */
export const EMAIL_INTL_LOCALES = { en: 'en-GB', sq: 'sq-AL' } as const satisfies Record<Locale, string>

const sentVia = ({ locale, sender }: { locale: Locale; sender: string }) => (locale === 'sq' ? `${sender} përmes ${SENDER_NAME}` : `${sender} via ${SENDER_NAME}`)

const OR_OPEN = { en: 'Or open this link:', sq: 'Ose hapni këtë lidhje:' } as const satisfies Record<Locale, string>

type EmailHtmlParams = {
  locale: Locale
  /** Plain text paragraphs above the button; escaped here */
  before: string[]
  /** Paragraphs already written as HTML, placed between `before` and the button */
  beforeHtml?: string[]
  button: { label: string; link: string }
  after: string[]
}

/** The one layout every email shares: paragraphs, a button, the link written out, then the closing lines */
const toEmailHtml = ({ locale, before, beforeHtml = [], button, after }: EmailHtmlParams) => `<!doctype html>
<html lang="${locale}">
  <body style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2937">
${[...before.map((line) => `    <p>${escapeHtml(line)}</p>`), ...beforeHtml.map((line) => `    <p>${line}</p>`)].join('\n')}
    <p><a href="${escapeHtml(button.link)}" style="display: inline-block; padding: 12px 20px; background: #1f2937; color: #ffffff; text-decoration: none; border-radius: 6px">${escapeHtml(button.label)}</a></p>
    <p>${OR_OPEN[locale]} <a href="${escapeHtml(button.link)}">${escapeHtml(button.link)}</a></p>
${after.map((line) => `    <p>${escapeHtml(line)}</p>`).join('\n')}
  </body>
</html>`

const INVITED_ROLE_PHRASES_SQ = {
  OWNER: 'si pronar',
  ADMIN: 'si administrator shkolle',
  LECTURER: 'si ligjërues',
  STUDENT: 'si nxënës',
  GUARDIAN: 'si prind ose kujdestar',
} as const satisfies Record<MemberRole, string>

export type InvitationEmail = {
  to: string
  /** The language the email is written in */
  locale: Locale
  inviterName: string
  inviterEmail: string
  organizationName: string
  role: MemberRole
  expiresAt: Date
  /** The organization's IANA time zone, so the expiry reads as its local day */
  timeZone: string
  link: string
}

export const sendInvitationEmail = ({ to, locale, inviterName, inviterEmail, organizationName, role, expiresAt, timeZone, link }: InvitationEmail) => {
  const expiry = new Intl.DateTimeFormat(EMAIL_INTL_LOCALES[locale], { dateStyle: 'long', timeZone }).format(expiresAt)
  const copy =
    locale === 'sq'
      ? {
          invited: `${inviterName} ju ftoi t’i bashkoheni ${organizationName} në Shigjetademy ${INVITED_ROLE_PHRASES_SQ[role]}.`,
          accept: 'Pranoni ftesën',
          expiry: `Kjo ftesë vlen deri më ${expiry}.`,
          ignore: 'Nëse nuk e prisnit, mund ta shpërfillni këtë email.',
          subject: `Jeni ftuar t’i bashkoheni ${organizationName}`,
        }
      : {
          invited: `${inviterName} invited you to join ${organizationName} on Shigjetademy ${INVITED_ROLE_PHRASES[role]}.`,
          accept: 'Accept invitation',
          expiry: `This invitation works until ${expiry}.`,
          ignore: 'If you weren’t expecting it, you can ignore this email.',
          subject: `You’re invited to join ${organizationName}`,
        }
  const text = [copy.invited, '', `${copy.accept}: ${link}`, '', copy.expiry, copy.ignore].join('\n')
  const html = toEmailHtml({ locale, before: [copy.invited], button: { label: copy.accept, link }, after: [`${copy.expiry} ${copy.ignore}`] })
  return deliver({
    from: { name: sentVia({ locale, sender: inviterName }), address: process.env.MAIL_FROM || DEFAULT_MAIL_FROM },
    to,
    replyTo: inviterEmail,
    subject: copy.subject,
    text,
    html,
  })
}

export type PaymentReminderEmail = {
  to: string
  /** The language the email is written in; the amount and dates arrive already formatted in it */
  locale: Locale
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

type PaymentReminderCopyParams = Omit<PaymentReminderEmail, 'to' | 'locale' | 'replyTo' | 'link'>

const getPaymentReminderCopy = ({ locale, ...params }: PaymentReminderCopyParams & { locale: Locale }) => {
  const { recipientFirstName, studentFirstName, isToStudent, organizationName, amount, dueDate, kind, pauseDate } = params
  const isOverdue = kind === 'OVERDUE'
  if (locale === 'sq') {
    const payment = isToStudent ? `Pagesa juaj për ${organizationName}` : `Pagesa për ${studentFirstName} në ${organizationName}`
    const access = isToStudent ? 'qasja juaj në mësim' : `qasja e ${studentFirstName} në mësim`
    return {
      subject: isOverdue ? `Pagesë e vonuar për ${organizationName}: ${amount}` : `Pagesë me afat më ${dueDate}: ${amount}`,
      greeting: `Përshëndetje ${recipientFirstName},`,
      lead: isOverdue ? `${payment} kishte afat më ${dueDate} dhe ende nuk është paguar.` : `${payment} ka afat më ${dueDate}.`,
      pause: isOverdue && pauseDate ? `Nëse ende nuk është paguar më ${pauseDate}, ${access} pezullohet derisa të paguhet. Notat, punimet dhe prezenca ruhen të gjitha.` : null,
      closing: isOverdue ? 'Nëse e keni paguar tashmë, mund ta shpërfillni këtë email.' : 'Mund të paguani online në çdo kohë para asaj date.',
      payOnline: 'Paguani online',
      payNow: 'Paguani tani',
    }
  }
  const whose = isToStudent ? 'your' : `${studentFirstName}’s`
  const whoseAtStart = isToStudent ? 'Your' : `${studentFirstName}’s`
  return {
    subject: isOverdue ? `Overdue payment for ${organizationName}: ${amount}` : `Payment due on ${dueDate}: ${amount}`,
    greeting: `Hello ${recipientFirstName},`,
    lead: isOverdue ? `${whoseAtStart} payment to ${organizationName} was due on ${dueDate} and is still unpaid.` : `${whoseAtStart} payment to ${organizationName} is due on ${dueDate}.`,
    pause: isOverdue && pauseDate ? `If it is still unpaid on ${pauseDate}, ${whose} learning access pauses until it is paid. Grades, work and attendance are all kept.` : null,
    closing: isOverdue ? 'If you have already paid, you can ignore this email.' : 'You can pay online any time before then.',
    payOnline: 'Pay online',
    payNow: 'Pay now',
  }
}

/** A reminder that an invoice falls due soon, or is overdue; one per invoice and stage */
export const sendPaymentReminderEmail = ({ to, locale, replyTo, link, ...params }: PaymentReminderEmail) => {
  const { organizationName, description, amount } = params
  const copy = getPaymentReminderCopy({ locale, ...params })
  const text = [copy.greeting, '', copy.lead, `${description}: ${amount}`, ...(copy.pause ? ['', copy.pause] : []), '', `${copy.payOnline}: ${link}`, '', copy.closing].join('\n')
  const html = toEmailHtml({
    locale,
    before: [copy.greeting, copy.lead],
    beforeHtml: [`<strong>${escapeHtml(description)}</strong>: ${escapeHtml(amount)}`, ...(copy.pause ? [escapeHtml(copy.pause)] : [])],
    button: { label: copy.payNow, link },
    after: [copy.closing],
  })
  return deliver({ from: { name: sentVia({ locale, sender: organizationName }), address: process.env.MAIL_FROM || DEFAULT_MAIL_FROM }, to, replyTo, subject: copy.subject, text, html })
}

export type VerificationEmail = {
  to: string
  locale: Locale
  firstName: string
  link: string
}

/** The link that confirms a new account's email; the account can't log in until it is opened */
export const sendVerificationEmail = ({ to, locale, firstName, link }: VerificationEmail) => {
  const copy =
    locale === 'sq'
      ? {
          greeting: `Përshëndetje ${firstName},`,
          body: 'Konfirmoni emailin për të përfunduar krijimin e llogarisë suaj në Shigjetademy.',
          action: 'Konfirmoni emailin',
          linkLine: 'Konfirmoni emailin',
          expiry: 'Lidhja vlen për 24 orë. Nëse nuk jeni regjistruar ju, mund ta shpërfillni këtë email.',
          subject: 'Konfirmoni emailin për Shigjetademy',
        }
      : {
          greeting: `Hi ${firstName},`,
          body: 'Confirm your email to finish creating your Shigjetademy account.',
          action: 'Confirm email',
          linkLine: 'Confirm your email',
          expiry: 'The link works for 24 hours. If you didn’t sign up, you can ignore this email.',
          subject: 'Confirm your email for Shigjetademy',
        }
  const text = [copy.greeting, '', copy.body, '', `${copy.linkLine}: ${link}`, '', copy.expiry].join('\n')
  const html = toEmailHtml({ locale, before: [copy.greeting, copy.body], button: { label: copy.action, link }, after: [copy.expiry] })
  const address = process.env.MAIL_FROM || DEFAULT_MAIL_FROM
  return deliver({ from: { name: SENDER_NAME, address }, to, replyTo: address, subject: copy.subject, text, html })
}

export type PasswordResetEmail = {
  to: string
  locale: Locale
  firstName: string
  link: string
}

/** The link that lets someone who forgot their password choose a new one */
export const sendPasswordResetEmail = ({ to, locale, firstName, link }: PasswordResetEmail) => {
  const copy =
    locale === 'sq'
      ? {
          greeting: `Përshëndetje ${firstName},`,
          body: 'Dikush kërkoi të rivendosë fjalëkalimin e llogarisë suaj në Shigjetademy. Zgjidhni një të ri me lidhjen më poshtë.',
          action: 'Rivendosni fjalëkalimin',
          linkLine: 'Rivendosni fjalëkalimin',
          expiry: 'Lidhja vlen për 1 orë. Nëse nuk e kërkuat ju, shpërfilleni këtë email dhe fjalëkalimi mbetet i njëjtë.',
          subject: 'Rivendosni fjalëkalimin tuaj në Shigjetademy',
        }
      : {
          greeting: `Hi ${firstName},`,
          body: 'Someone asked to reset the password for your Shigjetademy account. Choose a new one with the link below.',
          action: 'Reset password',
          linkLine: 'Reset your password',
          expiry: 'The link works for 1 hour. If you didn’t ask for this, ignore this email and your password stays the same.',
          subject: 'Reset your Shigjetademy password',
        }
  const text = [copy.greeting, '', copy.body, '', `${copy.linkLine}: ${link}`, '', copy.expiry].join('\n')
  const html = toEmailHtml({ locale, before: [copy.greeting, copy.body], button: { label: copy.action, link }, after: [copy.expiry] })
  const address = process.env.MAIL_FROM || DEFAULT_MAIL_FROM
  return deliver({ from: { name: SENDER_NAME, address }, to, replyTo: address, subject: copy.subject, text, html })
}

export type AbsenceAlertEmail = {
  to: string
  /** The language the email is written in; the day arrives already formatted in it */
  locale: Locale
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
export const sendAbsenceAlertEmail = ({ to, locale, guardianFirstName, studentFirstName, organizationName, replyTo, lesson, day, time, link }: AbsenceAlertEmail) => {
  const copy =
    locale === 'sq'
      ? {
          greeting: `Përshëndetje ${guardianFirstName},`,
          lead: `${studentFirstName} u shënua si mungues në ${lesson}, ${day} në orën ${time}.`,
          see: `Shihni prezencën e ${studentFirstName}`,
          button: 'Shihni prezencën',
          closing: `Nëse nuk e prisnit këtë, përgjigjuni këtij emaili për të kontaktuar ${organizationName}.`,
          subject: `${studentFirstName} mungoi: ${lesson}`,
        }
      : {
          greeting: `Hello ${guardianFirstName},`,
          lead: `${studentFirstName} was marked absent from ${lesson} on ${day} at ${time}.`,
          see: `See ${studentFirstName}’s attendance`,
          button: 'See attendance',
          closing: `If you weren’t expecting this, reply to this email to reach ${organizationName}.`,
          subject: `${studentFirstName} was absent: ${lesson}`,
        }
  const text = [copy.greeting, '', copy.lead, '', `${copy.see}: ${link}`, '', copy.closing].join('\n')
  const html = toEmailHtml({ locale, before: [copy.greeting, copy.lead], button: { label: copy.button, link }, after: [copy.closing] })
  return deliver({ from: { name: sentVia({ locale, sender: organizationName }), address: process.env.MAIL_FROM || DEFAULT_MAIL_FROM }, to, replyTo, subject: copy.subject, text, html })
}
