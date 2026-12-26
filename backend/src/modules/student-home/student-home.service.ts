import { todayIn } from '@shigjetademy/shared/calendar-day'
import { resolveOrganizationSettings } from '@shigjetademy/shared/organization-settings'
import type { MyAttendance, MySchool } from '@shigjetademy/shared/students'
import { toDate } from '@lib/calendar-day.ts'
import { periodSelect, toPeriodJson } from '@lib/current-period.ts'
import { prisma } from '@lib/prisma.ts'
import { getStudentAttendance } from '@modules/student-roster/student-attendance.ts'
import { getStudentGroups } from './student-groups.ts'

type GetMySchoolParams = {
  organizationId: string
  userId: string
}

export const StudentHomeService = {
  // Reads the academic period and group tables directly; the student only ever sees their own record and groups
  getMySchool: async ({ organizationId, userId }: GetMySchoolParams): Promise<MySchool> => {
    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: organizationId },
      select: { id: true, name: true, country: true, settings: { select: { time_zone: true, week_start: true, date_format: true, student_messaging_enabled: true, absence_alerts_enabled: true } } },
    })
    const settings = resolveOrganizationSettings({ stored: organization.settings, country: organization.country })
    const today = toDate(todayIn(settings.time_zone))
    const [student, year] = await Promise.all([
      prisma.student.findFirst({ where: { organization_id: organizationId, user_id: userId }, select: { id: true, first_name: true, last_name: true, student_number: true } }),
      prisma.academicYear.findFirst({
        where: { organization_id: organizationId, is_current: true },
        select: { ...periodSelect, terms: { where: { start_date: { lte: today }, end_date: { gte: today } }, select: periodSelect, take: 1 } },
      }),
    ])
    const term = year?.terms[0]
    const { groups, rescheduled_lessons } = student ? await getStudentGroups({ organizationId, studentId: student.id, today, weekStart: settings.week_start }) : { groups: [], rescheduled_lessons: [] }
    return {
      organization: { id: organization.id, name: organization.name },
      student: student && { first_name: student.first_name, last_name: student.last_name, student_number: student.student_number },
      academic_year: year ? toPeriodJson(year) : null,
      term: term ? toPeriodJson(term) : null,
      groups,
      rescheduled_lessons,
    }
  },

  /** The signed-in student's own marks in every group they were ever in, ended enrolments included; nothing when no record is linked to their login */
  getMyAttendance: async ({ organizationId, userId }: GetMySchoolParams): Promise<MyAttendance> => {
    const student = await prisma.student.findFirst({ where: { organization_id: organizationId, user_id: userId }, select: { id: true } })
    if (!student) return { attendance: [], summary: { present: 0, tardy: 0, absent: 0, rate: null } }
    const groups = await prisma.group.findMany({ where: { organization_id: organizationId, enrolments: { some: { student_id: student.id } } }, select: { id: true } })
    return getStudentAttendance({ studentId: student.id, groupIds: groups.map((group) => group.id) })
  },
}
