// A certificate that a student completed a course with one of its groups: the course and its level, the dates, the lecturer, attendance and the final
// average, signed by the lecturer and the owner as director. Built from the registers and grades already in the app; nothing is stored for it.
import { createHash } from 'node:crypto'
import type { CourseCertificate } from '@shigjetademy/shared/grades'
import { toDate, toDay } from '@lib/calendar-day.ts'
import { getOrganizationToday } from '@lib/current-period.ts'
import { HttpError } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import type { SpaceViewer } from '@modules/groups/space-access.ts'
import { toAttendanceSummary } from '@modules/student-roster/student-attendance.ts'
import { findReportStudentGroups, listStudentGrades } from './grades.service.ts'

const CERTIFICATE_NUMBER_LENGTH = 8

const getPersonName = (person: { first_name: string; last_name: string }) => `${person.first_name} ${person.last_name}`

/** A short code from the student and the group, so the same certificate always carries the same number */
const getCertificateNumber = ({ studentId, groupId }: { studentId: string; groupId: string }) =>
  `SH-${createHash('sha256').update(`${studentId}:${groupId}`).digest('hex').slice(0, CERTIFICATE_NUMBER_LENGTH).toUpperCase()}`

type GetCertificateParams = {
  organizationId: string
  viewer: SpaceViewer
  studentId: string
  groupId: string
}

export const CertificateService = {
  /** For staff and lecturers: a group of the student's they may report on, like the report card */
  getForStaff: async ({ organizationId, viewer, studentId, groupId }: GetCertificateParams): Promise<CourseCertificate> => {
    const { groups } = await findReportStudentGroups({ organizationId, viewer, studentId })
    const gradeGroup = groups.find((group) => group.id === groupId)
    if (!gradeGroup) throw new HttpError(404, 'This student isn’t in that group.')
    const [today, student, group, enrolment, organization, owner] = await Promise.all([
      getOrganizationToday({ db: prisma, organizationId }),
      prisma.student.findFirstOrThrow({ where: { id: studentId, organization_id: organizationId }, select: { id: true, first_name: true, last_name: true, student_number: true } }),
      prisma.group.findFirstOrThrow({
        where: { id: groupId, organization_id: organizationId },
        select: { id: true, name: true, course: { select: { name: true, level: true } }, academic_term: { select: { end_date: true } }, academic_year: { select: { end_date: true } } },
      }),
      prisma.groupEnrolment.findFirstOrThrow({ where: { group_id: groupId, student_id: studentId }, orderBy: { enrolled_on: 'asc' }, select: { enrolled_on: true } }),
      prisma.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { name: true, locations: { where: { is_main: true }, take: 1, select: { address: true, city: true } } } }),
      prisma.membership.findFirst({ where: { organization_id: organizationId, role: 'OWNER', status: 'ACTIVE' }, select: { user: { select: { first_name: true, last_name: true } } } }),
    ])
    const [grades, records, assignment] = await Promise.all([
      listStudentGrades({ organizationId, studentId, groups: [gradeGroup] }),
      prisma.attendanceRecord.findMany({ where: { student_id: studentId, group_id: groupId }, select: { status: true } }),
      prisma.groupLecturerAssignment.findFirst({
        where: { group_id: groupId, start_date: { lte: toDate(today) } },
        orderBy: { start_date: 'desc' },
        select: { lecturer: { select: { first_name: true, last_name: true } } },
      }),
    ])
    const periodEnd = group.academic_term?.end_date ?? group.academic_year?.end_date ?? null
    const endDay = periodEnd ? toDay(periodEnd) : today
    const mainLocation = organization.locations[0]
    const address = [mainLocation?.address, mainLocation?.city].filter(Boolean).join(', ')
    return {
      organization: { name: organization.name, address: address || null },
      student,
      course: group.course,
      group: { id: group.id, name: group.name },
      started_on: toDay(enrolment.enrolled_on),
      finished_on: endDay < today ? endDay : today,
      lecturer_name: assignment ? getPersonName(assignment.lecturer) : null,
      director_name: owner ? getPersonName(owner.user) : null,
      attendance_percent: toAttendanceSummary(records).rate,
      average_percent: grades[0]?.average?.percent ?? null,
      issued_on: today,
      certificate_number: getCertificateNumber({ studentId, groupId }),
    }
  },
}
