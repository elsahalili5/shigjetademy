import { fileURLToPath } from 'node:url'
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
  /** Images the HTML shows by cid, like the logo, sent inside the email so no image needs to be fetched from a website */
  attachments?: { filename: string; path: string; cid: string }[]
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

/** The logo every email shows at the top, inside the email itself; a small copy of the wordmark, shown at half size so it stays sharp */
const LOGO = { cid: 'shigjetademy-logo', filename: 'shigjetademy.png', path: fileURLToPath(new URL('../../assets/email-logo.png', import.meta.url)) } as const

const deliver = (email: OutgoingEmail) => {
  transport ??= createSmtpTransport()
  return transport({ ...email, attachments: [...(email.attachments ?? []), LOGO] })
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

const FOOTER = { en: 'Shigjetademy · Built in Kosovo by Shigjeta LLC', sq: 'Shigjetademy · Ndërtuar në Kosovë nga Shigjeta LLC' } as const satisfies Record<Locale, string>

// The site's colours, written out because email clients don't read CSS variables
const EMAIL_COLORS = { page: '#eef1ea', card: '#ffffff', border: '#e1e7df', ink: '#142a3d', ink2: '#45596c', ink3: '#66788a', link: '#0f7d5f', button: '#142a3d' } as const

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"

const paragraph = (html: string) => `<p style="margin: 0 0 16px; font-size: 16px; line-height: 1.6; color: ${EMAIL_COLORS.ink}">${html}</p>`

/**
 * The one layout every email shares: the logo, a white card with the paragraphs, a button and the link written out, the closing lines, and a footer.
 * Tables and inline styles, so it looks the same in Gmail, Outlook and phone mail apps.
 */
const toEmailHtml = ({ locale, before, beforeHtml = [], button, after }: EmailHtmlParams) => `<!doctype html>
<html lang="${locale}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body style="margin: 0; padding: 0; background: ${EMAIL_COLORS.page}; font-family: ${FONT}">
    <div style="display: none; max-height: 0; overflow: hidden">${escapeHtml(before.at(-1) ?? '')}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: ${EMAIL_COLORS.page}">
      <tr>
        <td align="center" style="padding: 32px 12px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px">
            <tr>
              <td style="padding: 0 4px 20px">
                <img src="cid:${LOGO.cid}" width="180" height="45" alt="Shigjetademy" style="display: block; width: 180px; height: 45px; border: 0" />
              </td>
            </tr>
            <tr>
              <td style="background: ${EMAIL_COLORS.card}; border: 1px solid ${EMAIL_COLORS.border}; border-radius: 16px; padding: 32px 28px">
                ${[...before.map((line) => paragraph(escapeHtml(line))), ...beforeHtml.map(paragraph)].join('\n                ')}
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 8px 0 20px">
                  <tr>
                    <td style="border-radius: 999px; background: ${EMAIL_COLORS.button}">
                      <a href="${escapeHtml(button.link)}" style="display: inline-block; padding: 14px 26px; font-size: 16px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 999px">${escapeHtml(button.label)}</a>
                    </td>
                  </tr>
                </table>
                <p style="margin: 0 0 24px; font-size: 13px; line-height: 1.5; color: ${EMAIL_COLORS.ink3}">${OR_OPEN[locale]} <a href="${escapeHtml(button.link)}" style="color: ${EMAIL_COLORS.link}; word-break: break-all">${escapeHtml(button.link)}</a></p>
                ${after.map((line) => `<p style="margin: 0 0 8px; font-size: 14px; line-height: 1.6; color: ${EMAIL_COLORS.ink2}">${escapeHtml(line)}</p>`).join('\n                ')}
              </td>
            </tr>
            <tr>
              <td align="center" style="padding: 20px 8px 0; font-size: 12px; line-height: 1.5; color: ${EMAIL_COLORS.ink3}">${escapeHtml(FOOTER[locale])}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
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

export type PlatformMessageEmail = {
  to: string
  locale: Locale
  firstName: string
  organizationName: string
  subject: string
  /** What the platform admin wrote; line breaks are kept as separate lines */
  message: string
  /** The platform admin, so a reply reaches them */
  replyTo: string
  link: string
}

/** A message from the Shigjetademy team to a school's owner */
export const sendPlatformMessageEmail = ({ to, locale, firstName, organizationName, subject, message, replyTo, link }: PlatformMessageEmail) => {
  const copy =
    locale === 'sq'
      ? { greeting: `Përshëndetje ${firstName},`, button: 'Hapni Shigjetademy', footnote: `Ky mesazh është nga ekipi i Shigjetademy për ${organizationName}. Përgjigjuni këtij emaili për t’iu përgjigjur.` }
      : { greeting: `Hello ${firstName},`, button: 'Open Shigjetademy', footnote: `This message is from the Shigjetademy team about ${organizationName}. Reply to this email to answer.` }
  const lines = message.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const text = [copy.greeting, '', ...lines, '', `${copy.button}: ${link}`, '', copy.footnote].join('\n')
  const html = toEmailHtml({ locale, before: [copy.greeting, ...lines], button: { label: copy.button, link }, after: [copy.footnote] })
  return deliver({ from: { name: SENDER_NAME, address: process.env.MAIL_FROM || DEFAULT_MAIL_FROM }, to, replyTo, subject, text, html })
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

type CertificateIssuedEmail = {
  to: string
  locale: Locale
  /** Who reads it: the student themselves, or a parent */
  firstName: string
  studentFirstName: string
  isForStudent: boolean
  course: string
  organizationName: string
  replyTo: string
  link: string
}

/** Tells a student, or their parent, that the school issued a certificate of completion they can open and download */
export const sendCertificateIssuedEmail = ({ to, locale, firstName, studentFirstName, isForStudent, course, organizationName, replyTo, link }: CertificateIssuedEmail) => {
  const copy =
    locale === 'sq'
      ? {
          greeting: `Përshëndetje ${firstName},`,
          lead: isForStudent ? `${organizationName} ju lëshoi një certifikatë përfundimi për ${course}. Urime!` : `${organizationName} i lëshoi ${studentFirstName} një certifikatë përfundimi për ${course}.`,
          see: 'Hapeni dhe shkarkojeni si PDF',
          button: 'Shihni certifikatën',
          closing: `Për çdo pyetje, përgjigjuni këtij emaili për të kontaktuar ${organizationName}.`,
          subject: isForStudent ? `Certifikata juaj për ${course}` : `Certifikata e ${studentFirstName} për ${course}`,
        }
      : {
          greeting: `Hello ${firstName},`,
          lead: isForStudent ? `${organizationName} issued you a certificate of completion for ${course}. Congratulations!` : `${organizationName} issued ${studentFirstName} a certificate of completion for ${course}.`,
          see: 'Open it and download it as a PDF',
          button: 'See the certificate',
          closing: `If you have a question, reply to this email to reach ${organizationName}.`,
          subject: isForStudent ? `Your certificate for ${course}` : `${studentFirstName}’s certificate for ${course}`,
        }
  const text = [copy.greeting, '', copy.lead, '', `${copy.see}: ${link}`, '', copy.closing].join('\n')
  const html = toEmailHtml({ locale, before: [copy.greeting, copy.lead], button: { label: copy.button, link }, after: [copy.closing] })
  return deliver({ from: { name: sentVia({ locale, sender: organizationName }), address: process.env.MAIL_FROM || DEFAULT_MAIL_FROM }, to, replyTo, subject: copy.subject, text, html })
}
