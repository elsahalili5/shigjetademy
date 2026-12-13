// A lecturer's teaching in a term, counted up to now, for the owner and admins with MANAGE_LECTURERS and for the lecturer themself.
// Nothing here has its own formula: sessions and who taught them come from the lesson calendar, attendance rates from the student attendance summary,
// and averages and the pass mark from the gradebook.
import type { GradeGroup } from '@shigjetademy/shared/grades'
import type { LecturerGroupOutcome, LecturerPerformance, LecturerSessionRef } from '@shigjetademy/shared/lecturers'
import { addDays, toClock, toDate, toDay } from '@lib/calendar-day.ts'
import { getOrganizationNow } from '@lib/current-period.ts'
import { HttpError } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import { getPermanentLecturerId, getSessions, getSubstitution, getTeachingLecturerId } from '@modules/attendance/lesson-calendar.ts'
import type { LessonGroup } from '@modules/attendance/lesson-calendar.ts'
import { lessonGroupSelectAll, toLessonGroup } from '@modules/attendance/lesson-group.ts'
import { findLecturerId } from '@modules/attendance/lecturer-lookup.ts'
import { isDatedInTerm, loadGroupsGrades, loadReportScope, toGroupPerformances } from '@modules/grades/grades.service.ts'
import type { TermFilter } from '@modules/grades/grades.service.ts'
import { toAttendanceSummary } from '@modules/student-roster/student-attendance.ts'

/** The report lists this many sessions without a register at most */
const MISSING_LIMIT = 20

const MS_PER_DAY = 86_400_000

const lecturerSelect = { id: true, first_name: true, last_name: true } as const

type Window = {
  start_date: string
  end_date: string
}

type Now = {
  day: string
  clock: string
}

type ComputeParams = {
  organizationId: string
  lecturer: { id: string; first_name: string; last_name: string }
  termId?: string
}

/** Every day from start to end, both included */
const eachDay = ({ start_date, end_date }: Window) => {
  const days: string[] = []
  for (let day = start_date; day <= end_date; day = addDays({ day, days: 1 })) days.push(day)
  return days
}

/** The days counted for one group: the term (or, without one, the group's own term or year), never past today */
const getGroupWindow = ({ term, group, now }: { term: Window | null; group: LessonGroup; now: Now }): Window | null => {
  const range = term ?? group.period
  const start = range.start_date > group.period.start_date ? range.start_date : group.period.start_date
  const endLimit = range.end_date < group.period.end_date ? range.end_date : group.period.end_date
  const end = endLimit < now.day ? endLimit : now.day
  return start <= end ? { start_date: start, end_date: end } : null
}

/** A session has happened once its start has passed in the organization's time zone */
const hasStarted = ({ day, startTime, now }: { day: string; startTime: string; now: Now }) => day < now.day || (day === now.day && startTime <= now.clock)

const sessionKey = ({ groupId, day, startTime }: { groupId: string; day: string; startTime: string }) => `${groupId}|${day}|${startTime}`

type TaughtSession = LecturerSessionRef & {
  isSubstitute: boolean
  hasRegister: boolean
}

type GroupWithLessons = {
  grade: GradeGroup
  lessons: LessonGroup
  /** Whether the lecturer was the group's permanent lecturer on any counted day */
  isOwn: boolean
  taught: TaughtSession[]
}

/** The sessions of the group the lecturer taught, by the lesson calendar: substitutes are credited, the group's lecturer is not, and moved or cancelled lessons don't count */
const readGroupSessions = ({ grade, lessons, lecturerId, window, now }: { grade: GradeGroup; lessons: LessonGroup; lecturerId: string; window: Window; now: Now }): GroupWithLessons => {
  const registers = new Set(lessons.registers.map((register) => sessionKey({ groupId: grade.id, day: register.date, startTime: register.start_time })))
  const taught: TaughtSession[] = []
  let isOwn = false
  for (const day of eachDay(window)) {
    if (getPermanentLecturerId({ group: lessons, day }) === lecturerId) isOwn = true
    if (getTeachingLecturerId({ group: lessons, day }) !== lecturerId) continue
    const isSubstitute = getSubstitution({ group: lessons, day })?.lecturer_id === lecturerId
    for (const session of getSessions({ group: lessons, day })) {
      if (!hasStarted({ day, startTime: session.start_time, now })) continue
      taught.push({ group: grade, date: day, start_time: session.start_time, isSubstitute, hasRegister: registers.has(sessionKey({ groupId: grade.id, day, startTime: session.start_time })) })
    }
  }
  return { grade, lessons, isOwn, taught }
}

/** The groups the lecturer was ever assigned to or covered, as the lesson calendar reads them, with their registers in the counted days */
const loadLecturerGroups = async ({ organizationId, lecturerId, term, now }: { organizationId: string; lecturerId: string; term: Window | null; now: Now }) => {
  const stored = await prisma.group.findMany({
    where: { organization_id: organizationId, OR: [{ lecturer_assignments: { some: { lecturer_id: lecturerId } } }, { substitutions: { some: { lecturer_id: lecturerId, cancelled_at: null } } }] },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
    select: lessonGroupSelectAll(),
  })
  const windows = stored.map((group) => ({ group, lessons: toLessonGroup(group) })).map(({ group, lessons }) => ({ group, lessons, window: getGroupWindow({ term, group: lessons, now }) }))
  const counted = windows.filter((item): item is typeof item & { window: Window } => item.window !== null)
  // Every register of these groups in their counted days: the sessions they mark, and the marks the attendance rates read
  const records = await prisma.attendanceRecord.findMany({
    where: { OR: counted.map(({ group, window }) => ({ group_id: group.id, date: { gte: toDate(window.start_date), lte: toDate(window.end_date) } })) },
    select: { group_id: true, date: true, start_time: true, status: true },
  })
  const groups = counted.map(({ group, lessons, window }) => {
    const registers = records.filter((record) => record.group_id === group.id).map((record) => ({ date: toDay(record.date), start_time: toClock(record.start_time) }))
    const unique = [...new Map(registers.map((register) => [`${register.date}|${register.start_time}`, register])).values()]
    const grade: GradeGroup = { id: group.id, name: group.name, course_name: group.course.name, is_archived: group.status === 'ARCHIVED' }
    return readGroupSessions({ grade, lessons: { ...lessons, registers: unique }, lecturerId, window, now })
  })
  return { groups, records }
}

type MarkingParams = {
  organizationId: string
  groupIds: string[]
  termFilter: TermFilter | null
  now: Date
}

/** Hand-ins of the groups' assignments dated in the term, marked or waiting, and the groups' tests held so far with or without results */
const loadMarking = async ({ organizationId, groupIds, termFilter, now }: MarkingParams): Promise<LecturerPerformance['marking']> => {
  const [handIns, tests] = await Promise.all([
    prisma.assignmentSubmission.findMany({
      where: { organization_id: organizationId, assignment: { group_id: { in: groupIds } } },
      select: { submitted_at: true, marked_at: true, assignment: { select: { due_at: true } } },
    }),
    prisma.test.findMany({
      where: { organization_id: organizationId, group_id: { in: groupIds } },
      select: { format: true, held_at: true, closes_at: true, released_at: true, _count: { select: { results: true } } },
    }),
  ])
  const termHandIns = handIns.filter((handIn) => isDatedInTerm({ filter: termFilter, date: handIn.assignment.due_at }))
  const marked = termHandIns.filter((handIn) => handIn.marked_at !== null)
  const markingDays = marked.map((handIn) => ((handIn.marked_at?.getTime() ?? 0) - handIn.submitted_at.getTime()) / MS_PER_DAY)
  const dueTests = tests.filter((test) => isDatedInTerm({ filter: termFilter, date: test.held_at }) && (test.format === 'ONLINE' ? !!test.closes_at && test.closes_at <= now : test.held_at <= now))
  const recordedTests = dueTests.filter((test) => (test.format === 'ONLINE' ? test.released_at !== null : test._count.results > 0))
  return {
    marked: marked.length,
    waiting: termHandIns.length - marked.length,
    average_days_to_mark: markingDays.length === 0 ? null : Math.round((markingDays.reduce((sum, days) => sum + Math.max(0, days), 0) / markingDays.length) * 10) / 10,
    tests_due: dueTests.length,
    tests_recorded: recordedTests.length,
  }
}

const toPercent = ({ part, whole }: { part: number; whole: number }) => (whole === 0 ? null : Math.round((part / whole) * 100))

const compute = async ({ organizationId, lecturer, termId }: ComputeParams): Promise<LecturerPerformance> => {
  const [{ reportTerms, termFilter }, now] = await Promise.all([loadReportScope({ organizationId, termId }), getOrganizationNow({ db: prisma, organizationId })])
  const term = reportTerms.term ? { start_date: reportTerms.term.start_date, end_date: reportTerms.term.end_date } : null
  const { groups, records } = await loadLecturerGroups({ organizationId, lecturerId: lecturer.id, term, now })

  const taught = groups.flatMap((group) => group.taught)
  const own = groups.filter((group) => group.isOwn)
  const ownIds = own.map((group) => group.grade.id)
  const [{ sources, students }, marking] = await Promise.all([
    loadGroupsGrades({ organizationId, groupIds: ownIds, termFilter }),
    loadMarking({ organizationId, groupIds: ownIds, termFilter, now: new Date() }),
  ])
  const { performances } = toGroupPerformances({ groups: own.map((group) => group.grade), sources, students })

  const outcomes = own.map((group, index): LecturerGroupOutcome => {
    const performance = performances[index]
    const taughtKeys = new Set(group.taught.map((session) => sessionKey({ groupId: group.grade.id, day: session.date, startTime: session.start_time })))
    // Attendance at the sessions this lecturer taught, so a substitute's sessions count for the substitute
    const marks = records.filter((record) => record.group_id === group.grade.id && taughtKeys.has(sessionKey({ groupId: record.group_id, day: toDay(record.date), startTime: toClock(record.start_time) })))
    return {
      group: group.grade,
      student_count: performance?.student_count ?? 0,
      average: performance?.average ?? null,
      below_pass_count: performance?.below_pass_count ?? 0,
      sessions_taught: group.taught.length,
      attendance: toAttendanceSummary(marks),
    }
  })

  const missing = taught.filter((session) => !session.hasRegister).toSorted((a, b) => b.date.localeCompare(a.date) || b.start_time.localeCompare(a.start_time))
  const taken = taught.length - missing.length
  const taughtGroupIds = new Set(taught.map((session) => session.group.id))
  return {
    ...reportTerms,
    lecturer,
    load: {
      group_count: new Set([...ownIds, ...taughtGroupIds]).size,
      student_count: new Set(students.map((student) => student.id)).size,
      sessions_taught: taught.length,
      substitute_sessions: taught.filter((session) => session.isSubstitute).length,
    },
    registers: {
      taken,
      due: taught.length,
      rate: toPercent({ part: taken, whole: taught.length }),
      missing_count: missing.length,
      missing: missing.slice(0, MISSING_LIMIT).map(({ group, date, start_time }) => ({ group, date, start_time })),
    },
    marking,
    groups: outcomes,
  }
}

export const LecturerPerformanceService = {
  // For the owner and admins the route let in; a lecturer of another organization answers 404, as one that doesn't exist
  getForStaff: async ({ organizationId, lecturerId, termId }: { organizationId: string; lecturerId: string; termId?: string }) => {
    const lecturer = await prisma.lecturer.findFirst({ where: { id: lecturerId, organization_id: organizationId }, select: lecturerSelect })
    if (!lecturer) throw new HttpError(404, 'Lecturer not found')
    return compute({ organizationId, lecturer, termId })
  },

  // The lecturer's own report, found through their login
  getMine: async ({ organizationId, userId, termId }: { organizationId: string; userId: string; termId?: string }) => {
    const lecturerId = await findLecturerId({ db: prisma, organizationId, userId })
    if (!lecturerId) throw new HttpError(404, 'No lecturer record is linked to your login.')
    const lecturer = await prisma.lecturer.findUniqueOrThrow({ where: { id: lecturerId }, select: lecturerSelect })
    return compute({ organizationId, lecturer, termId })
  },
}

