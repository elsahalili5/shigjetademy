// Tells a student's parents, in the app and by email, when the student is marked absent. An absence waits a few minutes first, so a mark
// changed straight back tells nobody. Each absence is claimed in the database before anyone is told, so a second run or a second server tells nobody twice.
import type { Prisma } from '@generated/prisma/client.ts'
import { addDays, toClock, toDate, toDay } from '@lib/calendar-day.ts'
import { EMAIL_INTL_LOCALES, sendAbsenceAlertEmail } from '@lib/mailer.ts'
import { prisma } from '@lib/prisma.ts'
import { createNotifications } from '@modules/notifications/create-notifications.ts'
import type { NewNotification } from '@modules/notifications/create-notifications.ts'
import { DEFAULT_LOCALE } from '@shigjetademy/shared/auth'
import type { Locale } from '@shigjetademy/shared/auth'

/** How long a mark stays absent before parents hear, so a mis-tap can be put right */
export const ABSENCE_ALERT_DELAY_MS = 10 * 60 * 1000

/** Only absences from the last couple of days: correcting an old register doesn't alarm anyone about last month */
const LOOKBACK_DAYS = 2

/** One run tells at most this many absences; the next run continues */
const BATCH_SIZE = 200

const DEFAULT_MAIL_FROM = 'no-reply@shigjetademy.local'

const appUrl = () => (process.env.APP_URL ?? 'http://localhost:5173').replace(/\/$/, '')

export const childAttendanceLink = (studentId: string) => `/dashboard/my-children/${studentId}?tab=progress`

const absenceSelect = {
  id: true,
  date: true,
  start_time: true,
  student: {
    select: {
      id: true,
      first_name: true,
      guardians: {
        select: {
          guardian: {
            select: { organization_id: true, first_name: true, email: true, user: { select: { email: true, locale: true, memberships: { where: { status: 'ACTIVE' }, select: { id: true, organization_id: true } } } } },
          },
        },
      },
    },
  },
  group: { select: { name: true, organization_id: true, course: { select: { name: true } }, organization: { select: { name: true, email: true } } } },
} as const satisfies Prisma.AttendanceRecordSelect

type Absence = Prisma.AttendanceRecordGetPayload<{ select: typeof absenceSelect }>

type Parent = { email: string | null; locale: Locale; firstName: string; membershipId: string | null }

/** The student's parents in the absence's organization: their email, and their membership there for the bell */
const getParents = (absence: Absence): Parent[] => {
  const organizationId = absence.group.organization_id
  const seen = new Set<string>()
  return absence.student.guardians.flatMap(({ guardian }): Parent[] => {
    if (guardian.organization_id !== organizationId) return []
    const email = (guardian.user?.email ?? guardian.email)?.trim().toLowerCase() ?? null
    const membershipId = guardian.user?.memberships.find((membership) => membership.organization_id === organizationId)?.id ?? null
    const key = email ?? membershipId
    if (!key || seen.has(key)) return []
    seen.add(key)
    return [{ email, locale: guardian.user?.locale ?? DEFAULT_LOCALE, firstName: guardian.first_name, membershipId }]
  })
}

// The bell's copy is stored in English and translated on screen; each email is written in its reader's language
const formatDay = ({ date, locale }: { date: Date; locale: Locale }) =>
  new Intl.DateTimeFormat(EMAIL_INTL_LOCALES[locale], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date)

/** Claims the absence and puts it in the parents' bells in one transaction, then emails them. Returns whether it was claimed. */
const alertParents = async (absence: Absence) => {
  const parents = getParents(absence)
  const organizationId = absence.group.organization_id
  const lesson = `${absence.group.name} · ${absence.group.course.name}`
  const day = formatDay({ date: absence.date, locale: DEFAULT_LOCALE })
  const time = toClock(absence.start_time)
  const isClaimed = await prisma.$transaction(async (tx) => {
    const { count } = await tx.attendanceRecord.updateMany({ where: { id: absence.id, status: 'ABSENT', absence_alerted_at: null }, data: { absence_alerted_at: new Date() } })
    if (count === 0) return false
    const notifications = parents.flatMap((parent): NewNotification[] =>
      parent.membershipId
        ? [
            {
              membershipId: parent.membershipId,
              organizationId,
              type: 'ABSENCE',
              title: `Absent: ${absence.student.first_name}`,
              body: `Marked absent from ${lesson} on ${day} at ${time}.`,
              link: childAttendanceLink(absence.student.id),
              sourceId: absence.id,
            },
          ]
        : [],
    )
    await createNotifications({ tx, notifications })
    return true
  })
  if (!isClaimed) return false
  // The bell already has it, so a failed email is logged rather than retried: a retry would email the other parents twice
  for (const parent of parents) {
    if (!parent.email) continue
    try {
      await sendAbsenceAlertEmail({
        to: parent.email,
        locale: parent.locale,
        guardianFirstName: parent.firstName,
        studentFirstName: absence.student.first_name,
        organizationName: absence.group.organization.name,
        replyTo: absence.group.organization.email ?? (process.env.MAIL_FROM || DEFAULT_MAIL_FROM),
        lesson,
        day: formatDay({ date: absence.date, locale: parent.locale }),
        time,
        link: `${appUrl()}${childAttendanceLink(absence.student.id)}`,
      })
    } catch (error) {
      console.error(`Emailing a parent about absence ${absence.id} failed`, error)
    }
  }
  return true
}

type SendAbsenceAlertsParams = {
  now?: Date
}

/** Tells parents about every absence that has stood for the delay, in organizations that keep alerts on. Returns how many absences were told. */
export const sendAbsenceAlerts = async ({ now = new Date() }: SendAbsenceAlertsParams = {}) => {
  const absences = await prisma.attendanceRecord.findMany({
    where: {
      status: 'ABSENT',
      absence_alerted_at: null,
      updated_at: { lte: new Date(now.getTime() - ABSENCE_ALERT_DELAY_MS) },
      date: { gte: toDate(addDays({ day: toDay(now), days: -LOOKBACK_DAYS })) },
      student: { status: 'ACTIVE' },
      group: { status: 'ACTIVE', organization: { status: 'ACTIVE', OR: [{ settings: null }, { settings: { absence_alerts_enabled: true } }] } },
    },
    orderBy: { updated_at: 'asc' },
    take: BATCH_SIZE,
    select: absenceSelect,
  })
  let alerted = 0
  for (const absence of absences) if (await alertParents(absence)) alerted += 1
  return alerted
}

type WithdrawAbsenceAlertParams = {
  tx: Prisma.TransactionClient
  recordId: string
}

/** A mark changed from absent takes the alert back out of the bells; an email already sent can't be taken back */
export const withdrawAbsenceAlert = ({ tx, recordId }: WithdrawAbsenceAlertParams) => tx.notification.deleteMany({ where: { type: 'ABSENCE', source_id: recordId } })
