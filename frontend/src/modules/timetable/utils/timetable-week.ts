import { createDayReader, getWeekday } from '@shigjetademy/shared/calendar-day'
import type { HandInStatus, StudentAssignment } from '@shigjetademy/shared/assignments'
import type { RescheduledLesson, Weekday } from '@shigjetademy/shared/groups'
import type { WeekStart } from '@shigjetademy/shared/organization-settings'
import type { MySchoolGroup } from '@shigjetademy/shared/students'
import type { StudentTest } from '@shigjetademy/shared/tests'
import { getWeekdaysInOrder } from '#/modules/schedule/utils/weekly-grid'

const DAYS_IN_WEEK = 7
const MS_PER_DAY = 86_400_000

type TimetableLesson = {
  kind: 'lesson'
  key: string
  groupName: string
  course: string
  room: string | null
  lecturer: string | null
  startTime: string
  endTime: string
  /** Moved here from another day or time */
  isMoved: boolean
}

type TimetableAssignment = {
  kind: 'assignment'
  key: string
  title: string
  groupName: string
  /** When it is due, 'HH:MM' */
  startTime: string
  status: HandInStatus
}

type TimetableTest = {
  kind: 'test'
  key: string
  title: string
  groupName: string
  /** When it is held, 'HH:MM' */
  startTime: string
}

export type TimetableItem = TimetableLesson | TimetableAssignment | TimetableTest

export type TimetableDay = {
  weekday: Weekday
  /** 'YYYY-MM-DD' */
  day: string
  isToday: boolean
  items: TimetableItem[]
}

type AddDaysParams = {
  day: string
  days: number
}

/** A calendar day moved by whole days, as 'YYYY-MM-DD' */
export const addDays = ({ day, days }: AddDaysParams) => new Date(new Date(`${day}T00:00:00.000Z`).getTime() + days * MS_PER_DAY).toISOString().slice(0, 10)

type GetClockParams = {
  iso: string
  timeZone: string
}

/** The wall-clock time of a moment in the organization's time zone, as 'HH:MM' */
const getClock = ({ iso, timeZone }: GetClockParams) => new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso))

type GetWeekStartDayParams = {
  today: string
  weekStart: WeekStart
  weekOffset: number
}

/** The first day of the organization's week that is `weekOffset` weeks from the one today is in */
export const getWeekStartDay = ({ today, weekStart, weekOffset }: GetWeekStartDayParams) => {
  const daysIntoWeek = getWeekdaysInOrder({ weekStart }).indexOf(getWeekday(today))
  return addDays({ day: today, days: weekOffset * DAYS_IN_WEEK - daysIntoWeek })
}

type GetTimetableWeekParams = {
  groups: MySchoolGroup[]
  rescheduledLessons: RescheduledLesson[]
  assignments: StudentAssignment[]
  tests: StudentTest[]
  weekStart: WeekStart
  /** 0 is the week today is in, -1 the one before */
  weekOffset: number
  /** The organization's today, 'YYYY-MM-DD' */
  today: string
  timeZone: string
}

/** The week's seven days, each with its regular lessons, lessons moved onto it, assignments due and tests held, earliest first. A regular lesson that was moved away leaves its original day. */
export const getTimetableWeek = ({ groups, rescheduledLessons, assignments, tests, weekStart, weekOffset, today, timeZone }: GetTimetableWeekParams): TimetableDay[] => {
  const firstDay = getWeekStartDay({ today, weekStart, weekOffset })
  const readDay = createDayReader(timeZone)
  const groupsById = new Map(groups.map((group) => [group.id, group]))
  const isMovedAway = ({ groupId, day, startTime }: { groupId: string; day: string; startTime: string }) =>
    rescheduledLessons.some((lesson) => lesson.group.id === groupId && lesson.original_date === day && lesson.original_start_time === startTime)

  return Array.from({ length: DAYS_IN_WEEK }, (_, index) => {
    const day = addDays({ day: firstDay, days: index })
    const weekday = getWeekday(day)

    const lessons = groups.flatMap((group) =>
      group.schedule
        .filter((entry) => entry.weekday === weekday && !isMovedAway({ groupId: group.id, day, startTime: entry.start_time }))
        .map((entry): TimetableItem => ({ kind: 'lesson', key: `lesson-${group.id}-${day}-${entry.start_time}`, groupName: group.name, course: group.course, room: group.location, lecturer: group.lecturer, startTime: entry.start_time, endTime: entry.end_time, isMoved: false })),
    )
    const movedLessons = rescheduledLessons
      .filter((lesson) => lesson.new_date === day)
      .map((lesson): TimetableItem => {
        const group = groupsById.get(lesson.group.id)
        return { kind: 'lesson', key: `moved-${lesson.id}`, groupName: lesson.group.name, course: lesson.group.course, room: group?.location ?? null, lecturer: group?.lecturer ?? null, startTime: lesson.new_start_time, endTime: lesson.new_end_time, isMoved: true }
      })
    const assignmentsDue = assignments
      .filter((assignment) => readDay(new Date(assignment.due_at)) === day)
      .map((assignment): TimetableItem => ({ kind: 'assignment', key: `assignment-${assignment.id}`, title: assignment.title, groupName: assignment.group.name, startTime: getClock({ iso: assignment.due_at, timeZone }), status: assignment.status }))
    const testsHeld = tests
      .filter((test) => readDay(new Date(test.held_at)) === day)
      .map((test): TimetableItem => ({ kind: 'test', key: `test-${test.id}`, title: test.title, groupName: test.group.name, startTime: getClock({ iso: test.held_at, timeZone }) }))

    const items = [...lessons, ...movedLessons, ...assignmentsDue, ...testsHeld].sort((a, b) => a.startTime.localeCompare(b.startTime) || a.key.localeCompare(b.key))
    return { weekday, day, isToday: day === today, items }
  })
}
