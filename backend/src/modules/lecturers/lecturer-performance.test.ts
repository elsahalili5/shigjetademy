import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import type { GradeOverview } from '@shigjetademy/shared/grades'
import type { LecturerPerformance } from '@shigjetademy/shared/lecturers'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createCourse, createOrganization, createUser, loginAs } from '../../../test/factories.ts'

type MemberKey = 'owner' | 'admin' | 'clerk' | 'arben' | 'teuta' | 'alba'

const ROLE_OF: Record<MemberKey, 'OWNER' | 'ADMIN' | 'LECTURER' | 'STUDENT'> = { owner: 'OWNER', admin: 'ADMIN', clerk: 'ADMIN', arben: 'LECTURER', teuta: 'LECTURER', alba: 'STUDENT' }

const MEMBER_KEYS = Object.keys(ROLE_OF) as MemberKey[]

const emailOf = (key: MemberKey) => `${key}@oxford.test`

const day = (value: string) => new Date(`${value}T00:00:00.000Z`)

const clock = (value: string) => new Date(`1970-01-01T${value}:00.000Z`)

let organizationId: string
let termId: string
let groupId: string
const lecturerIds = {} as Record<'arben' | 'teuta', string>
const studentIds = {} as Record<'alba' | 'dren', string>

const performanceOf = async ({ key, path }: { key: MemberKey; path: string }) => {
  const response = await request(app).get(`/api/organizations/${organizationId}${path}`).query({ term_id: termId }).set('Authorization', await loginAs(emailOf(key)))
  return response
}

const staffView = async (lecturer: 'arben' | 'teuta', key: MemberKey = 'owner') => {
  const response = await performanceOf({ key, path: `/lecturers/${lecturerIds[lecturer]}/performance` })
  expect(response.status, JSON.stringify(response.body)).toBe(200)
  return response.body.data as LecturerPerformance
}

const mark = async ({ studentId, date, start, status }: { studentId: string; date: string; start: string; status: 'PRESENT' | 'ABSENT' | 'TARDY' }) =>
  prisma.attendanceRecord.create({ data: { group_id: groupId, student_id: studentId, date: day(date), start_time: clock(start), status } })

/**
 * Term 5 to 30 October 2026, Group A meets Mondays 09:00 to 10:00 with Arben as its lecturer:
 * - 5 Oct: Arben teaches (a cancelled substitution by Teuta that day is ignored); register taken, Alba present and Dren absent
 * - 12 Oct: a holiday, no session
 * - 19 Oct: moved to Wednesday 21 Oct at 11:00; Arben teaches it there and takes no register
 * - 26 Oct: a cancelled reschedule leaves it in place; Teuta covers it as a substitute and takes the register, Alba late
 */
beforeEach(async () => {
  const users = {} as Record<MemberKey, { id: string }>
  for (const key of MEMBER_KEYS) users[key] = await createUser({ email: emailOf(key) })
  const organization = await createOrganization({
    name: 'Oxford Academy',
    ownerId: users.owner.id,
    members: MEMBER_KEYS.filter((key) => key !== 'owner').map((key) => ({ userId: users[key].id, role: ROLE_OF[key], permissions: key === 'admin' ? ['MANAGE_LECTURERS'] : [] })),
  })
  organizationId = organization.id
  const courseId = (await createCourse({ organizationId, name: 'Mathematics' })).id
  const year = await prisma.academicYear.create({ data: { organization_id: organizationId, name: '2026–27', start_date: day('2026-09-01'), end_date: day('2027-06-30'), is_current: true } })
  termId = (await prisma.academicTerm.create({ data: { academic_year_id: year.id, name: 'Autumn', start_date: day('2026-10-05'), end_date: day('2026-10-30') } })).id
  await prisma.academicHoliday.create({ data: { academic_year_id: year.id, name: 'Day off', start_date: day('2026-10-12'), end_date: day('2026-10-12') } })
  const lecturerOf = async (key: 'arben' | 'teuta') =>
    (await prisma.lecturer.create({ data: { organization_id: organizationId, first_name: key === 'arben' ? 'Arben' : 'Teuta', last_name: 'Person', employment_type: 'FULL_TIME', user_id: users[key].id } })).id
  lecturerIds.arben = await lecturerOf('arben')
  lecturerIds.teuta = await lecturerOf('teuta')
  const group = await prisma.group.create({ data: { organization_id: organizationId, course_id: courseId, name: 'Group A', academic_year_id: year.id, academic_term_id: termId } })
  groupId = group.id
  await prisma.groupMeeting.create({ data: { group_id: groupId, weekday: 'MONDAY', start_time: clock('09:00'), end_time: clock('10:00') } })
  await prisma.groupLecturerAssignment.create({ data: { group_id: groupId, lecturer_id: lecturerIds.arben, start_date: day('2020-01-01') } })
  await prisma.groupSubstitution.create({ data: { group_id: groupId, lecturer_id: lecturerIds.teuta, start_date: day('2026-10-26'), end_date: day('2026-10-26') } })
  await prisma.groupSubstitution.create({ data: { group_id: groupId, lecturer_id: lecturerIds.teuta, start_date: day('2026-10-05'), end_date: day('2026-10-05'), cancelled_at: new Date() } })
  await prisma.lessonReschedule.create({
    data: { group_id: groupId, original_date: day('2026-10-19'), original_start_time: clock('09:00'), new_date: day('2026-10-21'), new_start_time: clock('11:00'), new_end_time: clock('12:00') },
  })
  await prisma.lessonReschedule.create({
    data: { group_id: groupId, original_date: day('2026-10-26'), original_start_time: clock('09:00'), new_date: day('2026-10-28'), new_start_time: clock('11:00'), new_end_time: clock('12:00'), cancelled_at: new Date() },
  })
  const studentOf = async (name: string, number: string, userId?: string) =>
    (await prisma.student.create({ data: { organization_id: organizationId, first_name: name, last_name: 'Person', student_number: number, user_id: userId } })).id
  studentIds.alba = await studentOf('Alba', 'STU-1', users.alba.id)
  studentIds.dren = await studentOf('Dren', 'STU-2')
  for (const studentId of Object.values(studentIds)) await prisma.groupEnrolment.create({ data: { group_id: groupId, student_id: studentId, enrolled_on: day('2020-01-01') } })
  await mark({ studentId: studentIds.alba, date: '2026-10-05', start: '09:00', status: 'PRESENT' })
  await mark({ studentId: studentIds.dren, date: '2026-10-05', start: '09:00', status: 'ABSENT' })
  await mark({ studentId: studentIds.alba, date: '2026-10-26', start: '09:00', status: 'TARDY' })
  // Marking: one hand-in marked two days after it came in, one waiting; a paper test with results
  const authorId = (await prisma.membership.findFirstOrThrow({ where: { organization_id: organizationId, user_id: users.arben.id } })).id
  const assignment = await prisma.assignment.create({
    data: { organization_id: organizationId, author_membership_id: authorId, group_id: groupId, title: 'Homework 1', instructions: 'Do it.', due_at: new Date('2026-10-10T16:00:00.000Z'), max_points: 10 },
  })
  await prisma.assignmentSubmission.create({
    data: { organization_id: organizationId, assignment_id: assignment.id, student_id: studentIds.alba, text: 'Done', submitted_at: new Date('2026-10-09T10:00:00.000Z'), points: 8, marked_at: new Date('2026-10-11T10:00:00.000Z') },
  })
  await prisma.assignmentSubmission.create({ data: { organization_id: organizationId, assignment_id: assignment.id, student_id: studentIds.dren, text: 'Done', submitted_at: new Date('2026-10-09T12:00:00.000Z') } })
  const test = await prisma.test.create({ data: { organization_id: organizationId, author_membership_id: authorId, group_id: groupId, title: 'Quiz', held_at: new Date('2026-10-20T09:00:00.000Z'), max_points: 20 } })
  await prisma.testResult.create({ data: { organization_id: organizationId, test_id: test.id, student_id: studentIds.dren, points: 6, recorded_at: new Date('2026-10-21T09:00:00.000Z') } })
})

describe('lecturer performance: sessions', () => {
  it('counts the sessions the lecturer taught: no holiday, the moved lesson once on its new day, and not the one a substitute covered', async () => {
    const report = await staffView('arben')

    expect(report.term?.id).toBe(termId)
    expect(report.load).toEqual({ group_count: 1, student_count: 2, sessions_taught: 2, substitute_sessions: 0 })
    expect(report.registers).toMatchObject({ taken: 1, due: 2, rate: 50, missing_count: 1 })
    expect(report.registers.missing).toEqual([{ group: expect.objectContaining({ id: groupId, name: 'Group A' }), date: '2026-10-21', start_time: '11:00' }])
  })

  it('credits a covered session to the substitute who taught it, and ignores a cancelled substitution', async () => {
    const report = await staffView('teuta')

    expect(report.load).toEqual({ group_count: 1, student_count: 0, sessions_taught: 1, substitute_sessions: 1 })
    expect(report.registers).toMatchObject({ taken: 1, due: 1, rate: 100, missing: [] })
    // A substitute is not the group's lecturer, so its outcomes and marking are not theirs
    expect(report.groups).toEqual([])
    expect(report.marking).toMatchObject({ marked: 0, waiting: 0, tests_due: 0 })
  })
})

describe('lecturer performance: outcomes and marking', () => {
  it('reads averages and the pass mark from the gradebook, the same numbers as the grades overview', async () => {
    const report = await staffView('arben')
    const overview = (await performanceOf({ key: 'owner', path: '/grades/overview' })).body.data as GradeOverview

    const [group] = report.groups
    const fromGradebook = overview.groups.find((item) => item.group.id === groupId)
    expect(group?.average).toEqual(fromGradebook?.average)
    expect(group?.average?.percent).toBe(47)
    expect(group?.below_pass_count).toBe(1)
    expect(overview.below_pass_count).toBe(1)
    expect(group?.student_count).toBe(2)
  })

  it('reads attendance at the sessions the lecturer taught only, with present and late both counting as attended', async () => {
    const report = await staffView('arben')

    // 5 Oct only: Alba present, Dren absent; Alba's late mark on 26 Oct belongs to the substitute's session
    expect(report.groups[0]?.attendance).toEqual({ present: 1, tardy: 0, absent: 1, rate: 50 })
    expect(report.groups[0]?.sessions_taught).toBe(2)
  })

  it('counts hand-ins marked and waiting, the days to mark, and tests with results', async () => {
    const report = await staffView('arben')

    expect(report.marking).toEqual({ marked: 1, waiting: 1, average_days_to_mark: 2, tests_due: 1, tests_recorded: 1 })
  })
})

describe('lecturer performance: access', () => {
  it('lets the owner and admins with Lecturers read any lecturer, and refuses other admins, lecturers and students', async () => {
    expect((await performanceOf({ key: 'admin', path: `/lecturers/${lecturerIds.arben}/performance` })).status).toBe(200)
    expect((await performanceOf({ key: 'clerk', path: `/lecturers/${lecturerIds.arben}/performance` })).status).toBe(403)
    expect((await performanceOf({ key: 'teuta', path: `/lecturers/${lecturerIds.arben}/performance` })).status).toBe(403)
    expect((await performanceOf({ key: 'alba', path: `/lecturers/${lecturerIds.arben}/performance` })).status).toBe(403)
  })

  it('gives a lecturer their own report, the same as staff see, and no one else that route', async () => {
    const mine = await performanceOf({ key: 'arben', path: '/me/teaching/performance' })

    expect(mine.status).toBe(200)
    expect(mine.body.data).toEqual(await staffView('arben'))
    expect((await performanceOf({ key: 'owner', path: '/me/teaching/performance' })).status).toBe(403)
    expect((await performanceOf({ key: 'alba', path: '/me/teaching/performance' })).status).toBe(403)
  })

  it('answers 404 for a lecturer that is not the organization’s', async () => {
    const response = await performanceOf({ key: 'owner', path: '/lecturers/00000000-0000-4000-8000-000000000009/performance' })

    expect(response.status).toBe(404)
  })
})
