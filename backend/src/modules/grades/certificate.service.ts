// A certificate that a student completed a course with one of its groups: the course and its level, the dates, the lecturer, attendance and the final
// average, signed by the lecturer and the owner as director. Built from the registers and grades already in the app; nothing is stored for it.
import { createHash } from 'node:crypto'
import type { Prisma } from '@generated/prisma/client.ts'
import { DEFAULT_LOCALE } from '@shigjetademy/shared/auth'
import type { Locale, MemberRole } from '@shigjetademy/shared/auth'
import { courseCertificateSchema } from '@shigjetademy/shared/grades'
import type { CourseCertificate, IssueCertificateResult, IssuedCertificate, StaffCertificate, StudentCertificateStatus } from '@shigjetademy/shared/grades'
import { sendCertificateIssuedEmail } from '@lib/mailer.ts'
import { createNotifications } from '@modules/notifications/create-notifications.ts'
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

const DEFAULT_MAIL_FROM = 'no-reply@shigjetademy.local'

const appUrl = () => (process.env.APP_URL ?? 'http://localhost:5173').replace(/\/$/, '')

/** Where the student, or a parent, reads their certificates */
export const getCertificatesLink = ({ role, studentId }: { role: MemberRole; studentId: string }) =>
  role === 'GUARDIAN' ? `/dashboard/my-children/${studentId}?tab=certificates` : '/dashboard/my-certificates'

type CertificateReader = { email: string | null; locale: Locale; firstName: string; membershipId: string | null; role: MemberRole }

/** The student and their parents in this organization, once each: an email to write to and a membership for the bell, whichever they have */
const findReaders = async ({ db, organizationId, studentId }: { db: Prisma.TransactionClient; organizationId: string; studentId: string }) => {
  const membershipsHere = { where: { organization_id: organizationId, status: 'ACTIVE' }, select: { id: true } } as const
  const student = await db.student.findFirstOrThrow({
    where: { id: studentId, organization_id: organizationId },
    select: {
      first_name: true,
      user: { select: { email: true, locale: true, memberships: membershipsHere } },
      guardians: { where: { guardian: { organization_id: organizationId } }, select: { guardian: { select: { first_name: true, email: true, user: { select: { email: true, locale: true, memberships: membershipsHere } } } } } },
    },
  })
  const readers: CertificateReader[] = [
    { email: student.user?.email ?? null, locale: student.user?.locale ?? DEFAULT_LOCALE, firstName: student.first_name, membershipId: student.user?.memberships[0]?.id ?? null, role: 'STUDENT' },
    ...student.guardians.map(({ guardian }): CertificateReader => ({ email: guardian.user?.email ?? guardian.email, locale: guardian.user?.locale ?? DEFAULT_LOCALE, firstName: guardian.first_name, membershipId: guardian.user?.memberships[0]?.id ?? null, role: 'GUARDIAN' })),
  ]
  const seen = new Set<string>()
  const unique = readers.filter((reader) => {
    const key = reader.email?.trim().toLowerCase() || reader.membershipId
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
  return { studentFirstName: student.first_name, readers: unique }
}

const toIssuedCertificate = (row: { id: string; issued_at: Date; content: Prisma.JsonValue }): IssuedCertificate => ({
  id: row.id,
  issued_at: row.issued_at.toISOString(),
  certificate: courseCertificateSchema.parse(row.content),
})

type IssueParams = GetCertificateParams & { actorId: string }

export const CertificateService = {
  /** For staff and lecturers: a group of the student's they may report on, like the report card, and whether it was issued */
  getForStaff: async (params: GetCertificateParams): Promise<StaffCertificate> => {
    const [certificate, issued] = await Promise.all([
      buildCertificate(params),
      prisma.issuedCertificate.findUnique({ where: { student_id_group_id: { student_id: params.studentId, group_id: params.groupId } }, select: { issued_at: true } }),
    ])
    return { ...certificate, issued_at: issued?.issued_at.toISOString() ?? null }
  },

  /**
   * Issues the certificate as it reads now. The first issue puts it in the student's and parents' bells and emails them; issuing again only
   * updates what it says, so a corrected grade doesn't tell them twice.
   */
  issue: async ({ actorId, ...params }: IssueParams): Promise<IssueCertificateResult> => {
    const certificate = await buildCertificate(params)
    const content: Prisma.InputJsonValue = certificate
    const { organizationId, studentId, groupId } = params
    const outcome = await prisma.$transaction(async (tx) => {
      const existing = await tx.issuedCertificate.findUnique({ where: { student_id_group_id: { student_id: studentId, group_id: groupId } }, select: { id: true, issued_at: true } })
      if (existing) {
        await tx.issuedCertificate.update({ where: { id: existing.id }, data: { content, issued_by_user_id: actorId } })
        return { issuedAt: existing.issued_at, isFirst: false, readers: [], studentFirstName: '' }
      }
      const created = await tx.issuedCertificate.create({
        data: { organization_id: organizationId, student_id: studentId, group_id: groupId, certificate_number: certificate.certificate_number, content, issued_by_user_id: actorId },
        select: { id: true, issued_at: true },
      })
      const studentName = `${certificate.student.first_name} ${certificate.student.last_name}`
      await tx.activityLog.create({ data: { actor_id: actorId, action: 'CERTIFICATE_ISSUED', organization_id: organizationId, subject_name: `${studentName} · ${certificate.course.name}` } })
      const { readers, studentFirstName } = await findReaders({ db: tx, organizationId, studentId })
      await createNotifications({
        tx,
        notifications: readers.flatMap((reader) =>
          reader.membershipId
            ? [{ membershipId: reader.membershipId, organizationId, type: 'CERTIFICATE_ISSUED' as const, title: `Certificate: ${certificate.course.name}`, body: `${studentFirstName}’s certificate of completion is ready to open and download.`, link: getCertificatesLink({ role: reader.role, studentId }), sourceId: created.id }]
            : [],
        ),
      })
      return { issuedAt: created.issued_at, isFirst: true, readers, studentFirstName }
    })
    if (outcome.isFirst) {
      const organization = await prisma.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { name: true, email: true } })
      // The bell already has it, so a failed email is logged rather than retried
      for (const reader of outcome.readers) {
        if (!reader.email) continue
        try {
          await sendCertificateIssuedEmail({
            to: reader.email,
            locale: reader.locale,
            firstName: reader.firstName,
            studentFirstName: outcome.studentFirstName,
            isForStudent: reader.role === 'STUDENT',
            course: certificate.course.name,
            organizationName: organization.name,
            replyTo: organization.email ?? (process.env.MAIL_FROM || DEFAULT_MAIL_FROM),
            link: `${appUrl()}${getCertificatesLink({ role: reader.role, studentId })}`,
          })
        } catch (error) {
          console.error(`Emailing about certificate for student ${studentId} failed`, error)
        }
      }
    }
    return { issued_at: outcome.issuedAt.toISOString(), is_first_issue: outcome.isFirst }
  },

  /** Each of the student's groups this viewer reports on, with when its certificate was issued, for the student's page */
  listStatuses: async ({ organizationId, viewer, studentId }: Omit<GetCertificateParams, 'groupId'>): Promise<StudentCertificateStatus[]> => {
    const { groups } = await findReportStudentGroups({ organizationId, viewer, studentId })
    const issued = await prisma.issuedCertificate.findMany({ where: { organization_id: organizationId, student_id: studentId, group_id: { in: groups.map((group) => group.id) } }, select: { group_id: true, issued_at: true } })
    const issuedAt = new Map(issued.map((row) => [row.group_id, row.issued_at.toISOString()]))
    return groups.map((group) => ({ group, issued_at: issuedAt.get(group.id) ?? null }))
  },

  /** The certificates issued to one student, newest first; for the student themselves or a linked parent, checked by the route */
  listIssued: async ({ organizationId, studentId }: { organizationId: string; studentId: string }): Promise<IssuedCertificate[]> => {
    const rows = await prisma.issuedCertificate.findMany({ where: { organization_id: organizationId, student_id: studentId }, orderBy: { issued_at: 'desc' }, select: { id: true, issued_at: true, content: true } })
    return rows.map(toIssuedCertificate)
  },
}

/** The certificate as it reads today, from the registers and grades */
const buildCertificate = async ({ organizationId, viewer, studentId, groupId }: GetCertificateParams): Promise<CourseCertificate> => {
  {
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
  }
}
