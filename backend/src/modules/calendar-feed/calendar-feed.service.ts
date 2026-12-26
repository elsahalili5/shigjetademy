// A student's or lecturer's timetable as a calendar feed that Google or Apple Calendar subscribes to. Calendar apps can't sign in,
// so the feed is read by its secret token alone; the member creates, copies and resets that token from inside the app.
import { randomBytes } from 'node:crypto'
import type { MemberRole, Prisma } from '@generated/prisma/client.ts'
import { todayIn } from '@shigjetademy/shared/calendar-day'
import type { CalendarFeedLink } from '@shigjetademy/shared/calendar-feed'
import { resolveOrganizationSettings } from '@shigjetademy/shared/organization-settings'
import { addDays, toDay } from '@lib/calendar-day.ts'
import { HttpError } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import { getSessions, getSubstitution, getTeachingLecturerId } from '@modules/attendance/lesson-calendar.ts'
import type { LessonGroup, Session } from '@modules/attendance/lesson-calendar.ts'
import { lessonGroupSelectAll, toLessonGroup } from '@modules/attendance/lesson-group.ts'
import type { StoredLessonGroup } from '@modules/attendance/lesson-group.ts'
import { buildCalendar } from './calendar-ics.ts'
import type { CalendarEvent } from './calendar-ics.ts'

/** How far back the feed reaches, so last weeks' lessons stay in the calendar */
const DAYS_BEFORE_TODAY = 28
/** How far ahead it reaches; the group's term or school year usually ends sooner */
const DAYS_AFTER_TODAY = 366
const TOKEN_BYTES = 32

type MemberParams = {
  organizationId: string
  userId: string
}

const findMembership = async ({ organizationId, userId }: MemberParams) => {
  const membership = await prisma.membership.findUnique({ where: { user_id_organization_id: { user_id: userId, organization_id: organizationId } }, select: { id: true } })
  if (!membership) throw new HttpError(404, 'Membership not found')
  return membership
}

type FeedGroup = {
  stored: StoredLessonGroup
  lessons: LessonGroup
  /** The first day the member's lessons in it count from, like the day a student enrolled */
  from: string | null
}

type Window = {
  start: string
  end: string
}

const lecturerName = (lecturer: { first_name: string; last_name: string }) => `${lecturer.first_name} ${lecturer.last_name}`

/** Every day of the window that is also inside the group's term or year and on or after the member's first day */
const daysOf = ({ group, window }: { group: FeedGroup; window: Window }) => {
  const starts = [window.start, group.lessons.period.start_date, ...(group.from ? [group.from] : [])]
  const first = starts.toSorted().at(-1) ?? window.start
  const last = [window.end, group.lessons.period.end_date].toSorted()[0] ?? window.end
  const days: string[] = []
  for (let day = first; day <= last; day = addDays({ day, days: 1 })) days.push(day)
  return days
}

type ToEventParams = {
  group: FeedGroup
  day: string
  session: Session
  description: string | null
}

const toEvent = ({ group, day, session, description }: ToEventParams): CalendarEvent => {
  const moved = session.rescheduled_from ? `Moved from ${session.rescheduled_from.date} ${session.rescheduled_from.start_time}.` : null
  return {
    uid: `${group.stored.id}-${day}-${session.start_time.replace(':', '')}@shigjetademy`,
    day,
    startTime: session.start_time,
    endTime: session.end_time,
    summary: `${group.stored.course.name} · ${group.stored.name}`,
    location: group.stored.room?.name ?? null,
    description: [description, moved].filter(Boolean).join('\n') || null,
  }
}

const activeGroup = { status: 'ACTIVE' } as const satisfies Prisma.GroupWhereInput

type ReadEventsParams = {
  organizationId: string
  userId: string
  window: Window
}

/** A student's lessons in the groups they're in now, each with who teaches it that day */
const readStudentEvents = async ({ organizationId, userId, window }: ReadEventsParams) => {
  const student = await prisma.student.findFirst({ where: { organization_id: organizationId, user_id: userId }, select: { id: true } })
  if (!student) return []
  const enrolments = await prisma.groupEnrolment.findMany({
    where: { student_id: student.id, withdrawn_on: null, group: { organization_id: organizationId, ...activeGroup } },
    select: { enrolled_on: true, group: { select: lessonGroupSelectAll() } },
  })
  const groups = enrolments.map(({ enrolled_on, group }): FeedGroup => ({ stored: group, lessons: toLessonGroup(group), from: toDay(enrolled_on) }))
  const lecturerIds = [...new Set(groups.flatMap((group) => group.lessons.assignments.map((row) => row.lecturer_id)))]
  const lecturers = await prisma.lecturer.findMany({ where: { id: { in: lecturerIds } }, select: { id: true, first_name: true, last_name: true } })
  const names = new Map(lecturers.map((lecturer) => [lecturer.id, lecturerName(lecturer)]))
  return groups.flatMap((group) =>
    daysOf({ group, window }).flatMap((day) => {
      const substitution = getSubstitution({ group: group.lessons, day })
      const teacherId = getTeachingLecturerId({ group: group.lessons, day })
      const teacher = substitution ? lecturerName(substitution.lecturer) : teacherId ? names.get(teacherId) : undefined
      return getSessions({ group: group.lessons, day }).map((session) => toEvent({ group, day, session, description: teacher ? `Lecturer: ${teacher}` : null }))
    }),
  )
}

/** A lecturer's lessons: the days they teach a group, their own groups and the ones they cover */
const readLecturerEvents = async ({ organizationId, userId, window }: ReadEventsParams) => {
  const lecturer = await prisma.lecturer.findFirst({ where: { organization_id: organizationId, user_id: userId }, select: { id: true } })
  if (!lecturer) return []
  const stored = await prisma.group.findMany({
    where: {
      organization_id: organizationId,
      ...activeGroup,
      OR: [{ lecturer_assignments: { some: { lecturer_id: lecturer.id } } }, { substitutions: { some: { lecturer_id: lecturer.id, cancelled_at: null } } }],
    },
    select: lessonGroupSelectAll(),
  })
  return stored.flatMap((item) => {
    const group: FeedGroup = { stored: item, lessons: toLessonGroup(item), from: null }
    return daysOf({ group, window })
      .filter((day) => getTeachingLecturerId({ group: group.lessons, day }) === lecturer.id)
      .flatMap((day) => {
        const isCover = getSubstitution({ group: group.lessons, day })?.lecturer_id === lecturer.id
        return getSessions({ group: group.lessons, day }).map((session) => toEvent({ group, day, session, description: isCover ? 'You are covering this lesson.' : null }))
      })
  })
}

type ReadMemberEventsParams = ReadEventsParams & {
  role: MemberRole
}

/** Students and lecturers have a timetable; nobody else's feed has lessons in it */
const readMemberEvents = ({ role, ...params }: ReadMemberEventsParams) => {
  switch (role) {
    case 'STUDENT':
      return readStudentEvents(params)
    case 'LECTURER':
      return readLecturerEvents(params)
    case 'OWNER':
    case 'ADMIN':
    case 'GUARDIAN':
      return Promise.resolve([])
    default: {
      const unhandled: never = role
      throw new Error(`Unhandled member role: ${String(unhandled)}`)
    }
  }
}

const byStart = (a: CalendarEvent, b: CalendarEvent) => a.day.localeCompare(b.day) || a.startTime.localeCompare(b.startTime)

export const CalendarFeedService = {
  getMyLink: async (params: MemberParams): Promise<CalendarFeedLink> => {
    const membership = await findMembership(params)
    const feed = await prisma.calendarFeed.findUnique({ where: { membership_id: membership.id }, select: { token: true } })
    return { token: feed?.token ?? null }
  },

  /** A new link; an older one stops working at once */
  resetMyLink: async (params: MemberParams): Promise<CalendarFeedLink> => {
    const membership = await findMembership(params)
    const token = randomBytes(TOKEN_BYTES).toString('base64url')
    await prisma.calendarFeed.upsert({ where: { membership_id: membership.id }, create: { membership_id: membership.id, token }, update: { token, created_at: new Date() } })
    return { token }
  },

  /**
   * The .ics file behind a token, or null when the token is unknown, the member has left, or the school is closed. A private school suspended by
   * the platform loses its feeds with the rest of its access; a public school never does. A student with an overdue fee keeps theirs: it is only their timetable.
   */
  readFeed: async ({ token, now }: { token: string; now: Date }) => {
    const feed = await prisma.calendarFeed.findUnique({
      where: { token },
      select: {
        membership: {
          select: {
            role: true,
            status: true,
            user_id: true,
            organization: { select: { id: true, name: true, status: true, sector: true, country: true, settings: { select: { time_zone: true, week_start: true, date_format: true, student_messaging_enabled: true, absence_alerts_enabled: true } } } },
          },
        },
      },
    })
    if (!feed || feed.membership.status !== 'ACTIVE') return null
    const { role, user_id: userId, organization } = feed.membership
    const isOpen = organization.status === 'ACTIVE' || (organization.status === 'SUSPENDED' && organization.sector === 'PUBLIC')
    if (!isOpen) return null
    const { time_zone: timeZone } = resolveOrganizationSettings({ stored: organization.settings, country: organization.country })
    const today = todayIn(timeZone)
    const window = { start: addDays({ day: today, days: -DAYS_BEFORE_TODAY }), end: addDays({ day: today, days: DAYS_AFTER_TODAY }) }
    const events = await readMemberEvents({ role, organizationId: organization.id, userId, window })
    return buildCalendar({ name: `${organization.name} timetable`, timeZone, events: events.toSorted(byStart), now })
  },
}
