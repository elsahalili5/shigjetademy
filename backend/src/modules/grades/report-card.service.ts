// A student's report card for one term: for each of their groups, the lecturer, the average over marked work, how much work was marked or missing, and
// attendance in the term, with the organization's letterhead. Built from the grades and registers already in the app; nothing is stored for it.
import { PERCENT } from '@shigjetademy/shared/grades'
import type { GradeAverage, GradeGroup, ReportCard, ReportCardGroup } from '@shigjetademy/shared/grades'
import { toDate, toDay } from '@lib/calendar-day.ts'
import { getOrganizationToday } from '@lib/current-period.ts'
import { HttpError } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import { activeEnrolments } from '@modules/groups/group-selects.ts'
import type { SpaceViewer } from '@modules/groups/space-access.ts'
import { toAttendanceSummary } from '@modules/student-roster/student-attendance.ts'
import { findReportStudentGroups, listStudentGrades, loadReportScope } from './grades.service.ts'

/** The average over several groups' marked work taken together, as if it were one group */
const combineAverages = (averages: Array<GradeAverage | null>): GradeAverage | null => {
  const marked = averages.filter((average): average is GradeAverage => average !== null)
  if (marked.length === 0) return null
  const points = marked.reduce((sum, average) => sum + average.points, 0)
  const maxPoints = marked.reduce((sum, average) => sum + average.max_points, 0)
  return { points, max_points: maxPoints, percent: Math.round((points / maxPoints) * PERCENT) }
}

const getStudentName = (person: { first_name: string; last_name: string }) => `${person.first_name} ${person.last_name}`

type BuildReportCardParams = {
  organizationId: string
  studentId: string
  /** The groups the card covers; the caller has decided which the viewer may read */
  groups: GradeGroup[]
  termId?: string
}

const buildReportCard = async ({ organizationId, studentId, groups, termId }: BuildReportCardParams): Promise<ReportCard> => {
  const groupIds = groups.map((group) => group.id)
  const [{ reportTerms, termFilter }, today, student, organization] = await Promise.all([
    loadReportScope({ organizationId, termId }),
    getOrganizationToday({ db: prisma, organizationId }),
    prisma.student.findFirstOrThrow({ where: { id: studentId, organization_id: organizationId }, select: { id: true, first_name: true, last_name: true, student_number: true, date_of_birth: true } }),
    prisma.organization.findUniqueOrThrow({
      where: { id: organizationId },
      select: { name: true, phone: true, email: true, locations: { where: { is_main: true }, take: 1, select: { address: true, city: true } } },
    }),
  ])
  const term = reportTerms.term
  const [groupGrades, records, assignments] = await Promise.all([
    listStudentGrades({ organizationId, studentId, groups, termFilter }),
    prisma.attendanceRecord.findMany({
      where: { student_id: studentId, group_id: { in: groupIds }, ...(term ? { date: { gte: toDate(term.start_date), lte: toDate(term.end_date) } } : {}) },
      select: { group_id: true, status: true },
    }),
    prisma.groupLecturerAssignment.findMany({
      where: { group_id: { in: groupIds }, start_date: { lte: toDate(today) }, OR: [{ end_date: null }, { end_date: { gte: toDate(today) } }] },
      select: { group_id: true, lecturer: { select: { first_name: true, last_name: true } } },
    }),
  ])
  const lecturerOf = new Map(assignments.map((assignment) => [assignment.group_id, getStudentName(assignment.lecturer)]))
  const cardGroups: ReportCardGroup[] = groupGrades.map(({ group, grades, average }) => ({
    group,
    lecturer_name: lecturerOf.get(group.id) ?? null,
    average,
    marked_count: grades.filter((grade) => grade.cell.status === 'MARKED').length,
    missing_count: grades.filter((grade) => grade.cell.status === 'MISSING').length,
    attendance: toAttendanceSummary(records.filter((record) => record.group_id === group.id)),
  }))
  const mainLocation = organization.locations[0]
  const address = [mainLocation?.address, mainLocation?.city].filter(Boolean).join(', ')
  return {
    ...reportTerms,
    organization: { name: organization.name, address: address || null, phone: organization.phone, email: organization.email },
    student: { id: student.id, first_name: student.first_name, last_name: student.last_name, student_number: student.student_number, date_of_birth: student.date_of_birth ? toDay(student.date_of_birth) : null },
    groups: cardGroups,
    average: combineAverages(cardGroups.map((group) => group.average)),
    attendance: toAttendanceSummary(records),
    issued_on: today,
  }
}

/** The groups the student is actively enrolled in, by name: what the student and their parents read */
const loadEnrolledGroups = async ({ organizationId, studentId }: { organizationId: string; studentId: string }): Promise<GradeGroup[]> => {
  const groups = await prisma.group.findMany({
    where: { organization_id: organizationId, enrolments: { some: { student_id: studentId, ...activeEnrolments } } },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
    select: { id: true, name: true, status: true, course: { select: { name: true } } },
  })
  return groups.map((group) => ({ id: group.id, name: group.name, course_name: group.course.name, is_archived: group.status === 'ARCHIVED' }))
}

export const ReportCardService = {
  /** For staff and lecturers: the groups of the student's they may report on, like the student report */
  getForStaff: async ({ organizationId, viewer, studentId, termId }: { organizationId: string; viewer: SpaceViewer; studentId: string; termId?: string }) => {
    const { student, groups } = await findReportStudentGroups({ organizationId, viewer, studentId })
    return buildReportCard({ organizationId, studentId: student.id, groups, termId })
  },

  /** For the signed-in student: their own card */
  getMine: async ({ organizationId, userId, termId }: { organizationId: string; userId: string; termId?: string }) => {
    const student = await prisma.student.findFirst({ where: { organization_id: organizationId, user_id: userId, status: 'ACTIVE' }, select: { id: true } })
    if (!student) throw new HttpError(403, 'Your school hasn’t linked a student record to your login yet.')
    return buildReportCard({ organizationId, studentId: student.id, groups: await loadEnrolledGroups({ organizationId, studentId: student.id }), termId })
  },

  /** For a parent: a linked child's card; the route confirmed the link */
  getForChild: async ({ organizationId, studentId, termId }: { organizationId: string; studentId: string; termId?: string }) =>
    buildReportCard({ organizationId, studentId, groups: await loadEnrolledGroups({ organizationId, studentId }), termId }),
}
