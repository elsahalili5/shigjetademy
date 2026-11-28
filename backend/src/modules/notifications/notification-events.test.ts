import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { NotificationItem } from '@shigjetademy/shared/notifications'
import { app } from '../../app.ts'
import { addDays, toDate } from '@lib/calendar-day.ts'
import { getOrganizationToday } from '@lib/current-period.ts'
import { prisma } from '@lib/prisma.ts'
import type { MemberRole, NotificationType } from '@generated/prisma/enums.ts'
import { createCourse, createOrganization, createUser, loginAs } from '../../../test/factories.ts'
import { createNotifications } from './create-notifications.ts'

type MemberKey = 'owner' | 'admin' | 'clerk' | 'arben' | 'teuta' | 'alba' | 'dren' | 'besa' | 'gent'

const ROLE_OF: Record<MemberKey, MemberRole> = {
  owner: 'OWNER',
  admin: 'ADMIN',
  clerk: 'ADMIN',
  arben: 'LECTURER',
  teuta: 'LECTURER',
  alba: 'STUDENT',
  dren: 'STUDENT',
  besa: 'STUDENT',
  gent: 'GUARDIAN',
}

const MEMBER_KEYS = Object.keys(ROLE_OF) as MemberKey[]

const emailOf = (key: string) => `${key}@oxford.test`

const DUE_AT = '2030-11-20T16:00:00.000Z'

const HELD_AT = '2030-11-21T09:00:00.000Z'

let organizationId: string
let otherOrganizationId: string
let groupAId: string
let groupBId: string
let today: string
const membershipIds = {} as Record<string, string>
const studentIds = {} as Record<string, string>
const users = {} as Record<string, { id: string }>

const authed = (key: string) => loginAs(emailOf(key))

const listOf = async ({ key, orgId = organizationId }: { key: string; orgId?: string }) => {
  const response = await request(app).get(`/api/organizations/${orgId}/notifications`).set('Authorization', await authed(key))
  expect(response.status, JSON.stringify(response.body)).toBe(200)
  return response.body.data as NotificationItem[]
}

/** How many notifications of the type each member sees, for those who see any */
const countsOf = async ({ type, keys = MEMBER_KEYS }: { type: NotificationType; keys?: string[] }) => {
  const counts: Record<string, number> = {}
  for (const key of keys) {
    const count = (await listOf({ key })).filter((item) => item.type === type).length
    if (count > 0) counts[key] = count
  }
  return counts
}

/** The same as countsOf, read from the database: the lecturer matrix has more logins than the login rate limit allows */
const storedCountsOf = async ({ type, keys }: { type: NotificationType; keys: string[] }) => {
  const counts: Record<string, number> = {}
  for (const key of keys) {
    const count = await prisma.notification.count({ where: { membership_id: membershipIds[key], type } })
    if (count > 0) counts[key] = count
  }
  return counts
}

const everyone = (keys: string[]) => Object.fromEntries(keys.map((key) => [key, 1]))

const setAssignment = async ({ key, groupId = groupAId }: { key: string; groupId?: string }) => {
  const response = await request(app)
    .post(`/api/organizations/${organizationId}/assignments`)
    .set('Authorization', await authed(key))
    .field('group_id', groupId)
    .field('title', 'Limits worksheet')
    .field('instructions', 'Answer questions 1 to 5.')
    .field('due_at', DUE_AT)
    .field('max_points', '20')
  expect(response.status, JSON.stringify(response.body)).toBe(201)
  return response.body.data as { id: string }
}

const setTest = async ({ key, groupId = groupAId }: { key: string; groupId?: string }) => {
  const response = await request(app)
    .post(`/api/organizations/${organizationId}/tests`)
    .set('Authorization', await authed(key))
    .send({ group_id: groupId, title: 'Unit 3 test', description: 'Chapters 4 to 6.', held_at: HELD_AT, max_points: 40 })
  expect(response.status, JSON.stringify(response.body)).toBe(201)
  return response.body.data as { id: string }
}

const handInAndMark = async ({ points = 18 }: { points?: number } = {}) => {
  const assignment = await setAssignment({ key: 'arben' })
  const handIn = await request(app)
    .put(`/api/organizations/${organizationId}/assignments/${assignment.id}/submission`)
    .set('Authorization', await authed('alba'))
    .field('text', 'My answers.')
  expect(handIn.status, JSON.stringify(handIn.body)).toBe(200)
  const submissionId = handIn.body.data.hand_in.id as string
  return { assignmentId: assignment.id, submissionId, mark: (body: object = { points, feedback: 'Good work.' }) => markHandIn({ assignmentId: assignment.id, submissionId, body }) }
}

type MarkParams = {
  assignmentId: string
  submissionId: string
  body: object
  key?: string
}

const markHandIn = async ({ assignmentId, submissionId, body, key = 'arben' }: MarkParams) =>
  request(app).put(`/api/organizations/${organizationId}/assignments/${assignmentId}/submissions/${submissionId}/mark`).set('Authorization', await authed(key)).send(body)

type RecordParams = {
  testId: string
  entries: { student: string; points: number | null; isAbsent?: boolean }[]
  key?: string
}

const recordResults = async ({ testId, entries, key = 'arben' }: RecordParams) => {
  const response = await request(app)
    .put(`/api/organizations/${organizationId}/tests/${testId}/results`)
    .set('Authorization', await authed(key))
    .send({ results: entries.map((entry) => ({ student_id: studentIds[entry.student], points: entry.points, is_absent: entry.isAbsent ?? false, feedback: '' })) })
  expect(response.status, JSON.stringify(response.body)).toBe(200)
}

type AddLecturerParams = {
  key: string
  assignments?: { from: number; to: number | null }[]
  substitutions?: { from: number; to: number; isCancelled?: boolean }[]
  groupId?: string
}

const dayFrom = (offset: number) => toDate(addDays({ day: today, days: offset }))

/** A lecturer with a login in the organization, teaching the group on the given days relative to today */
const addLecturer = async ({ key, assignments = [], substitutions = [], groupId = groupAId }: AddLecturerParams) => {
  users[key] = await createUser({ email: emailOf(key) })
  const membership = await prisma.membership.create({ data: { user_id: users[key].id, organization_id: organizationId, role: 'LECTURER' } })
  membershipIds[key] = membership.id
  const lecturer = await prisma.lecturer.create({ data: { organization_id: organizationId, first_name: key, last_name: 'Person', employment_type: 'FULL_TIME', user_id: users[key].id } })
  for (const item of assignments) {
    await prisma.groupLecturerAssignment.create({ data: { group_id: groupId, lecturer_id: lecturer.id, start_date: dayFrom(item.from), end_date: item.to === null ? null : dayFrom(item.to) } })
  }
  for (const item of substitutions) {
    await prisma.groupSubstitution.create({ data: { group_id: groupId, lecturer_id: lecturer.id, start_date: dayFrom(item.from), end_date: dayFrom(item.to), cancelled_at: item.isCancelled ? new Date() : null } })
  }
  return lecturer.id
}

const countRows = (where: object = {}) => prisma.notification.count({ where })

beforeAll(async () => {
  process.env.ASSIGNMENTS_DIR = await mkdtemp(path.join(tmpdir(), 'notification-events-test-'))
})

afterAll(async () => {
  await rm(process.env.ASSIGNMENTS_DIR ?? '', { recursive: true, force: true })
  delete process.env.ASSIGNMENTS_DIR
})

beforeEach(async () => {
  for (const key of MEMBER_KEYS) users[key] = await createUser({ email: emailOf(key) })
  const permissionsOf = (key: MemberKey) => (key === 'admin' ? (['MANAGE_GRADES', 'MANAGE_TESTS'] as const) : [])
  const organization = await createOrganization({
    name: 'Oxford Academy',
    ownerId: users.owner.id,
    members: MEMBER_KEYS.filter((key) => key !== 'owner').map((key) => ({ userId: users[key].id, role: ROLE_OF[key], permissions: [...permissionsOf(key)] })),
  })
  organizationId = organization.id
  today = await getOrganizationToday({ db: prisma, organizationId })
  for (const membership of await prisma.membership.findMany({ where: { organization_id: organizationId } })) {
    const key = MEMBER_KEYS.find((candidate) => users[candidate].id === membership.user_id)
    if (key) membershipIds[key] = membership.id
  }
  const mathId = (await createCourse({ organizationId, name: 'Mathematics' })).id
  const yearId = (await prisma.academicYear.create({ data: { organization_id: organizationId, name: '2026–27', start_date: new Date('2026-09-01'), end_date: new Date('2027-06-30'), is_current: true } })).id
  const lecturerOf = async (key: MemberKey) => (await prisma.lecturer.create({ data: { organization_id: organizationId, first_name: key, last_name: 'Person', employment_type: 'FULL_TIME', user_id: users[key].id } })).id
  const studentOf = async (key: MemberKey, number: string) => {
    const student = await prisma.student.create({ data: { organization_id: organizationId, first_name: key, last_name: 'Person', student_number: number, user_id: users[key].id } })
    studentIds[key] = student.id
    return student.id
  }
  const addGroup = async (name: string, lecturerId: string) => {
    const group = await prisma.group.create({ data: { organization_id: organizationId, course_id: mathId, name, academic_year_id: yearId } })
    await prisma.groupLecturerAssignment.create({ data: { group_id: group.id, lecturer_id: lecturerId, start_date: new Date('2020-01-01') } })
    return group.id
  }
  groupAId = await addGroup('Group A', await lecturerOf('arben'))
  groupBId = await addGroup('Group B', await lecturerOf('teuta'))
  await prisma.groupEnrolment.create({ data: { group_id: groupAId, student_id: await studentOf('alba', 'STU-1'), enrolled_on: new Date('2020-01-01') } })
  await prisma.groupEnrolment.create({ data: { group_id: groupAId, student_id: await studentOf('dren', 'STU-3'), enrolled_on: new Date('2020-01-01') } })
  await prisma.groupEnrolment.create({ data: { group_id: groupBId, student_id: await studentOf('besa', 'STU-2'), enrolled_on: new Date('2020-01-01') } })
  const guardian = await prisma.guardian.create({ data: { organization_id: organizationId, first_name: 'Gent', last_name: 'Person', user_id: users.gent.id } })
  await prisma.studentGuardian.create({ data: { student_id: studentIds.alba, guardian_id: guardian.id, relationship: 'FATHER' } })

  // Another organization with its own people, one of them the same login as Alba
  const otherOwner = await createUser({ email: 'owner@yllka.test' })
  const other = await createOrganization({ name: 'Yllka Kindergarten', ownerId: otherOwner.id, members: [{ userId: users.alba.id, role: 'STUDENT' }, { userId: users.gent.id, role: 'GUARDIAN' }] })
  otherOrganizationId = other.id
  const otherCourseId = (await createCourse({ organizationId: otherOrganizationId, name: 'Play' })).id
  const otherYearId = (await prisma.academicYear.create({ data: { organization_id: otherOrganizationId, name: '2026–27', start_date: new Date('2026-09-01'), end_date: new Date('2027-06-30'), is_current: true } })).id
  const otherGroup = await prisma.group.create({ data: { organization_id: otherOrganizationId, course_id: otherCourseId, name: 'Stars', academic_year_id: otherYearId } })
  const otherStudent = await prisma.student.create({ data: { organization_id: otherOrganizationId, first_name: 'Alba', last_name: 'Person', student_number: 'STU-1', user_id: users.alba.id } })
  await prisma.groupEnrolment.create({ data: { group_id: otherGroup.id, student_id: otherStudent.id, enrolled_on: new Date('2020-01-01') } })
})

describe('an assignment is set', () => {
  it('notifies the group’s students, their guardians, its lecturers, the owner and admins with Grades, but not the author or anyone else', async () => {
    const assignment = await setAssignment({ key: 'arben' })

    expect(await countsOf({ type: 'ASSIGNMENT' })).toEqual(everyone(['owner', 'admin', 'alba', 'dren', 'gent']))
    const [row] = await prisma.notification.findMany({ where: { membership_id: membershipIds.alba, type: 'ASSIGNMENT' } })
    expect(row).toMatchObject({ source_id: assignment.id, organization_id: organizationId })
  })

  it('notifies the lecturers too when the owner sets it, and leaves out the owner', async () => {
    await setAssignment({ key: 'owner' })

    expect(await countsOf({ type: 'ASSIGNMENT' })).toEqual(everyone(['admin', 'arben', 'alba', 'dren', 'gent']))
  })

  it('notifies nobody of another group’s assignment', async () => {
    await setAssignment({ key: 'teuta', groupId: groupBId })

    expect(await countsOf({ type: 'ASSIGNMENT' })).toEqual(everyone(['owner', 'admin', 'besa']))
  })

  it('links each person to the page that shows it to them', async () => {
    const assignment = await setAssignment({ key: 'owner' })

    expect((await listOf({ key: 'arben' }))[0].link).toBe(`/dashboard/assignments/${assignment.id}`)
    expect((await listOf({ key: 'admin' }))[0].link).toBe(`/dashboard/assignments/${assignment.id}`)
    expect((await listOf({ key: 'alba' }))[0].link).toBe('/dashboard/assignments')
    expect((await listOf({ key: 'gent' }))[0].link).toBe('/dashboard/my-children')
  })

  it('sends nothing when the assignment is refused', async () => {
    const response = await request(app).post(`/api/organizations/${organizationId}/assignments`).set('Authorization', await authed('arben')).field('group_id', groupBId).field('title', 'x').field('instructions', 'y').field('due_at', DUE_AT).field('max_points', '20')

    expect(response.status).toBe(403)
    expect(await countRows()).toBe(0)
  })
})

describe('a test is set', () => {
  it('notifies the group’s students, guardians, lecturers, the owner and admins with Tests, but not the author or anyone else', async () => {
    const test = await setTest({ key: 'arben' })

    expect(await countsOf({ type: 'TEST' })).toEqual(everyone(['owner', 'admin', 'alba', 'dren', 'gent']))
    const [row] = await prisma.notification.findMany({ where: { membership_id: membershipIds.dren, type: 'TEST' } })
    expect(row.source_id).toBe(test.id)
  })

  it('notifies the lecturers when an admin sets it, and not an admin without Tests', async () => {
    await setTest({ key: 'admin' })

    expect(await countsOf({ type: 'TEST' })).toEqual(everyone(['owner', 'arben', 'alba', 'dren', 'gent']))
  })

  it('links each person to the page that shows it to them', async () => {
    const test = await setTest({ key: 'owner' })

    expect((await listOf({ key: 'arben' }))[0].link).toBe(`/dashboard/tests/${test.id}`)
    expect((await listOf({ key: 'alba' }))[0].link).toBe('/dashboard/tests')
    expect((await listOf({ key: 'gent' }))[0].link).toBe('/dashboard/my-children')
  })
})

describe('who is left out', () => {
  it('skips members who are no longer active, students who left the group or were archived, and archived lecturers', async () => {
    await prisma.membership.update({ where: { id: membershipIds.alba }, data: { status: 'REMOVED' } })
    await prisma.membership.update({ where: { id: membershipIds.gent }, data: { status: 'REMOVED' } })
    await prisma.membership.update({ where: { id: membershipIds.admin }, data: { status: 'REMOVED' } })
    await prisma.student.update({ where: { id: studentIds.dren }, data: { status: 'ARCHIVED' } })
    await prisma.lecturer.updateMany({ where: { user_id: users.arben.id }, data: { status: 'ARCHIVED' } })

    await setAssignment({ key: 'owner' })
    await setTest({ key: 'owner' })

    expect(await countRows()).toBe(0)
  })

  it('skips a student who withdrew from the group', async () => {
    await prisma.groupEnrolment.updateMany({ where: { student_id: studentIds.dren }, data: { withdrawn_on: new Date('2026-10-01') } })

    await setAssignment({ key: 'arben' })

    expect(await countsOf({ type: 'ASSIGNMENT' })).toEqual(everyone(['owner', 'admin', 'alba', 'gent']))
  })

  it('skips a removed lecturer’s notification even when the lecturer teaches the group', async () => {
    await prisma.membership.update({ where: { id: membershipIds.arben }, data: { status: 'REMOVED' } })

    await setAssignment({ key: 'owner' })

    expect(await countRows({ membership_id: membershipIds.arben })).toBe(0)
  })

  it('never notifies another organization, even for the same login', async () => {
    await setAssignment({ key: 'arben' })
    await setTest({ key: 'arben' })

    expect(await countRows({ organization_id: otherOrganizationId })).toBe(0)
    expect(await listOf({ key: 'alba', orgId: otherOrganizationId })).toEqual([])
    expect(await listOf({ key: 'gent', orgId: otherOrganizationId })).toEqual([])
    expect(await listOf({ key: 'owner' })).toHaveLength(2)
  })

  it('gives a member who is an admin and a guardian one notification', async () => {
    const guardian = await prisma.guardian.create({ data: { organization_id: organizationId, first_name: 'Admin', last_name: 'Person', user_id: users.admin.id } })
    await prisma.studentGuardian.create({ data: { student_id: studentIds.dren, guardian_id: guardian.id, relationship: 'MOTHER' } })

    await setAssignment({ key: 'arben' })

    expect(await countRows({ membership_id: membershipIds.admin })).toBe(1)
  })
})

describe('who counts as a lecturer of the group', () => {
  it('notifies everyone who teaches it today or will, and nobody who stopped or never taught it', async () => {
    await addLecturer({ key: 'futurePerm', assignments: [{ from: 1, to: null }] })
    await addLecturer({ key: 'pastPerm', assignments: [{ from: -30, to: -1 }] })
    await addLecturer({ key: 'endsToday', assignments: [{ from: -30, to: 0 }] })
    await addLecturer({ key: 'subToday', substitutions: [{ from: -1, to: 1 }] })
    await addLecturer({ key: 'subFuture', substitutions: [{ from: 3, to: 5 }] })
    await addLecturer({ key: 'subPast', substitutions: [{ from: -5, to: -2 }] })
    await addLecturer({ key: 'subCancelled', substitutions: [{ from: 0, to: 2, isCancelled: true }] })
    await addLecturer({ key: 'both', assignments: [{ from: 1, to: null }], substitutions: [{ from: 0, to: 0 }] })
    await addLecturer({ key: 'otherGroup', assignments: [{ from: -30, to: null }], groupId: groupBId })
    const keys = ['arben', 'teuta', 'futurePerm', 'pastPerm', 'endsToday', 'subToday', 'subFuture', 'subPast', 'subCancelled', 'both', 'otherGroup']

    await setAssignment({ key: 'owner' })

    expect(await storedCountsOf({ type: 'ASSIGNMENT', keys })).toEqual(everyone(['arben', 'futurePerm', 'endsToday', 'subToday', 'subFuture', 'both']))
  })

  it('gives a lecturer who is both permanent and a substitute one notification', async () => {
    await addLecturer({ key: 'both', assignments: [{ from: -2, to: null }], substitutions: [{ from: 0, to: 3 }] })

    await setTest({ key: 'owner' })

    expect(await countRows({ membership_id: membershipIds.both, type: 'TEST' })).toBe(1)
  })
})

describe('a hand-in is marked', () => {
  it('notifies that student and their guardian only, and not the marker or other students', async () => {
    const { submissionId, mark } = await handInAndMark()

    const response = await mark()

    expect(response.status, JSON.stringify(response.body)).toBe(200)
    expect(await countsOf({ type: 'ASSIGNMENT_MARKED' })).toEqual(everyone(['alba', 'gent']))
    const [row] = await prisma.notification.findMany({ where: { membership_id: membershipIds.alba, type: 'ASSIGNMENT_MARKED' } })
    expect(row.source_id).toBe(submissionId)
    expect((await listOf({ key: 'alba' }))[0].link).toBe('/dashboard/assignments')
    expect((await listOf({ key: 'gent' }))[0].link).toBe(`/dashboard/my-children/${studentIds.alba}`)
  })

  it('does not notify again when the mark is changed', async () => {
    const { mark } = await handInAndMark()

    await mark()
    await mark({ points: 12, feedback: 'Better on re-reading.' })

    expect(await countsOf({ type: 'ASSIGNMENT_MARKED' })).toEqual(everyone(['alba', 'gent']))
  })

  it('sends nothing when the mark is refused', async () => {
    const { mark } = await handInAndMark()

    const response = await mark({ points: 99, feedback: '' })

    expect(response.status).toBe(400)
    expect(await countRows({ type: 'ASSIGNMENT_MARKED' })).toBe(0)
  })
})

describe('test results are recorded', () => {
  it('notifies each student with a result and their guardian only, not the marker or students left off', async () => {
    const test = await setTest({ key: 'arben' })

    await recordResults({ testId: test.id, entries: [{ student: 'alba', points: 31 }] })

    expect(await countsOf({ type: 'TEST_RESULT' })).toEqual(everyone(['alba', 'gent']))
    const result = await prisma.testResult.findFirstOrThrow({ where: { test_id: test.id, student_id: studentIds.alba } })
    const [row] = await prisma.notification.findMany({ where: { membership_id: membershipIds.alba, type: 'TEST_RESULT' } })
    expect(row.source_id).toBe(result.id)
    expect((await listOf({ key: 'gent' }))[0].link).toBe(`/dashboard/my-children/${studentIds.alba}`)
  })

  it('notifies an absent student, and not one whose result is cleared', async () => {
    const test = await setTest({ key: 'arben' })

    await recordResults({ testId: test.id, entries: [{ student: 'alba', points: null }, { student: 'dren', points: null, isAbsent: true }] })

    expect(await countsOf({ type: 'TEST_RESULT' })).toEqual(everyone(['dren']))
  })

  it('does not notify again when the sheet is saved again, edited or not', async () => {
    const test = await setTest({ key: 'arben' })
    await recordResults({ testId: test.id, entries: [{ student: 'alba', points: 31 }] })

    await recordResults({ testId: test.id, entries: [{ student: 'alba', points: 31 }] })
    await recordResults({ testId: test.id, entries: [{ student: 'alba', points: 35 }, { student: 'dren', points: 20 }] })

    expect(await countsOf({ type: 'TEST_RESULT' })).toEqual(everyone(['alba', 'gent', 'dren']))
  })
})

describe('creating notifications', () => {
  const baseNotification = () => ({ membershipId: membershipIds.alba, organizationId, type: 'TEST' as const, title: 'New test', body: 'Unit 3', link: '/dashboard/tests', sourceId: crypto.randomUUID() })

  it('ignores a duplicate of the same member, type and source', async () => {
    const notification = baseNotification()

    await prisma.$transaction((tx) => createNotifications({ tx, notifications: [notification, notification] }))
    await prisma.$transaction((tx) => createNotifications({ tx, notifications: [notification] }))

    expect(await countRows()).toBe(1)
  })

  it('keeps one row when two identical calls run at once', async () => {
    const notification = baseNotification()

    await Promise.all([prisma.$transaction((tx) => createNotifications({ tx, notifications: [notification] })), prisma.$transaction((tx) => createNotifications({ tx, notifications: [notification] }))])

    expect(await countRows()).toBe(1)
  })

  it('leaves nothing behind when the transaction rolls back', async () => {
    const failed = prisma.$transaction(async (tx) => {
      await createNotifications({ tx, notifications: [baseNotification()] })
      throw new Error('The event failed after notifying')
    })

    await expect(failed).rejects.toThrow('The event failed after notifying')
    expect(await countRows()).toBe(0)
  })

  it('does nothing for an empty list', async () => {
    await prisma.$transaction((tx) => createNotifications({ tx, notifications: [] }))

    expect(await countRows()).toBe(0)
  })
})
