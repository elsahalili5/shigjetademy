import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createCourse, createOrganization, createUser, loginAs } from '../../../test/factories.ts'

// A guardian reads and hands in for a linked child as that child's student. Arta (no login) and Besa are siblings in different groups.
let organizationId: string
let artaId: string
let besaId: string
let strangerChildId: string
let groupAId: string
let groupBId: string
let assignmentAId: string
let assignmentBId: string

const childPath = ({ studentId, route }: { studentId: string; route: string }) => `/api/organizations/${organizationId}/me/children/${studentId}/${route}`

const get = async ({ email, studentId, route }: { email: string; studentId: string; route: string }) => request(app).get(childPath({ studentId, route })).set('Authorization', await loginAs(email))

const DRITA = 'drita@family.test'

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-31T10:00:00.000Z'))
  const owner = await createUser({ email: 'owner@oxford.test' })
  const drita = await createUser({ email: DRITA })
  const other = await createUser({ email: 'other@family.test' })
  const student = await createUser({ email: 'student@oxford.test' })
  organizationId = (
    await createOrganization({
      name: 'Oxford Academy',
      ownerId: owner.id,
      members: [
        { userId: drita.id, role: 'GUARDIAN' },
        { userId: other.id, role: 'GUARDIAN' },
        { userId: student.id, role: 'STUDENT' },
      ],
    })
  ).id
  const addStudent = (firstName: string, studentNumber: string) => prisma.student.create({ data: { organization_id: organizationId, first_name: firstName, last_name: 'Gashi', student_number: studentNumber } })
  // Neither child has an email or a login of their own
  artaId = (await addStudent('Arta', 'STU-0001')).id
  besaId = (await addStudent('Besa', 'STU-0002')).id
  strangerChildId = (await addStudent('Stranger', 'STU-0003')).id
  const guardian = await prisma.guardian.create({ data: { organization_id: organizationId, first_name: 'Drita', last_name: 'Gashi', email: DRITA, user_id: drita.id } })
  const otherGuardian = await prisma.guardian.create({ data: { organization_id: organizationId, first_name: 'Other', last_name: 'Parent', email: 'other@family.test', user_id: other.id } })
  await prisma.studentGuardian.createMany({
    data: [
      { guardian_id: guardian.id, student_id: artaId, relationship: 'MOTHER' },
      { guardian_id: guardian.id, student_id: besaId, relationship: 'MOTHER' },
      { guardian_id: otherGuardian.id, student_id: strangerChildId, relationship: 'FATHER' },
    ],
  })
  const year = await prisma.academicYear.create({ data: { organization_id: organizationId, name: '2026–27', start_date: new Date('2026-09-01'), end_date: new Date('2027-06-30'), is_current: true } })
  const course = await createCourse({ organizationId, name: 'Mathematics' })
  const addGroup = (name: string) => prisma.group.create({ data: { organization_id: organizationId, course_id: course.id, name, academic_year_id: year.id } })
  groupAId = (await addGroup('Group A')).id
  groupBId = (await addGroup('Group B')).id
  const enrol = (groupId: string, studentId: string) => prisma.groupEnrolment.create({ data: { group_id: groupId, student_id: studentId, enrolled_on: new Date('2026-09-01') } })
  await enrol(groupAId, artaId)
  await enrol(groupBId, besaId)
  const authorMembershipId = (await prisma.membership.findFirstOrThrow({ where: { organization_id: organizationId, user_id: owner.id } })).id
  const addAssignment = (groupId: string, title: string) =>
    prisma.assignment.create({ data: { organization_id: organizationId, group_id: groupId, author_membership_id: authorMembershipId, title, instructions: 'Do it.', due_at: new Date('2026-11-10T10:00:00.000Z'), max_points: 10 } })
  assignmentAId = (await addAssignment(groupAId, 'Essay for Group A')).id
  assignmentBId = (await addAssignment(groupBId, 'Sheet for Group B')).id
  const addTest = (groupId: string, title: string) =>
    prisma.test.create({ data: { organization_id: organizationId, group_id: groupId, author_membership_id: authorMembershipId, title, held_at: new Date('2026-11-12T09:00:00.000Z'), max_points: 50 } })
  await addTest(groupAId, 'Test for Group A')
  await addTest(groupBId, 'Test for Group B')
  const addNote = (groupId: string, title: string) =>
    prisma.material.create({ data: { organization_id: organizationId, space_kind: 'GROUP', group_id: groupId, author_membership_id: authorMembershipId, kind: 'NOTE', title, body: 'Read this.' } })
  await addNote(groupAId, 'Notes for Group A')
  await addNote(groupBId, 'Notes for Group B')
})

afterEach(() => {
  vi.useRealTimers()
})

const titles = (response: request.Response) => (response.body.data as { title: string }[]).map((item) => item.title)

describe('A child’s assignments', () => {
  it('lists the child’s own assignments, even though the child has no login, and nothing from a sibling’s group', async () => {
    expect((await prisma.student.findUniqueOrThrow({ where: { id: artaId } })).user_id).toBeNull()

    const arta = await get({ email: DRITA, studentId: artaId, route: 'assignments' })
    const besa = await get({ email: DRITA, studentId: besaId, route: 'assignments' })

    expect(arta.status).toBe(200)
    expect(titles(arta)).toEqual(['Essay for Group A'])
    expect(titles(besa)).toEqual(['Sheet for Group B'])
    expect(arta.body.data[0]).toMatchObject({ status: 'NOT_HANDED_IN', can_hand_in: true, can_edit: false, can_remove: false })
  })

  it('hands in for the child, shows it as theirs, and keeps the sibling’s assignment untouched', async () => {
    const auth = await loginAs(DRITA)

    const handIn = await request(app).put(childPath({ studentId: artaId, route: `assignments/${assignmentAId}/submission` })).set('Authorization', auth).field('text', 'My answer')

    expect(handIn.status).toBe(200)
    expect(handIn.body.data).toMatchObject({ status: 'HANDED_IN', hand_in: { text: 'My answer' } })
    const stored = await prisma.assignmentSubmission.findFirstOrThrow({ where: { assignment_id: assignmentAId } })
    expect(stored.student_id).toBe(artaId)
    expect(await prisma.assignmentSubmission.count({ where: { assignment_id: assignmentBId } })).toBe(0)
    expect((await get({ email: DRITA, studentId: artaId, route: 'assignments' })).body.data[0].status).toBe('HANDED_IN')
    expect((await get({ email: DRITA, studentId: besaId, route: 'assignments' })).body.data[0].status).toBe('NOT_HANDED_IN')
  })

  it('refuses a hand-in for an assignment of a group the child isn’t in, such as a sibling’s', async () => {
    const response = await request(app)
      .put(childPath({ studentId: artaId, route: `assignments/${assignmentBId}/submission` }))
      .set('Authorization', await loginAs(DRITA))
      .field('text', 'Wrong child')

    expect(response.status).toBe(404)
    expect(await prisma.assignmentSubmission.count()).toBe(0)
  })

  it('refuses a hand-in once the child’s hand-in is marked', async () => {
    const auth = await loginAs(DRITA)
    await request(app).put(childPath({ studentId: artaId, route: `assignments/${assignmentAId}/submission` })).set('Authorization', auth).field('text', 'First')
    await prisma.assignmentSubmission.updateMany({ where: { assignment_id: assignmentAId }, data: { points: 8, marked_at: new Date() } })

    const again = await request(app).put(childPath({ studentId: artaId, route: `assignments/${assignmentAId}/submission` })).set('Authorization', auth).field('text', 'Second')

    expect(again.status).toBe(403)
  })
})

describe('A child’s tests', () => {
  it('lists only the tests of the child’s own groups', async () => {
    expect(titles(await get({ email: DRITA, studentId: artaId, route: 'tests' }))).toEqual(['Test for Group A'])
    expect(titles(await get({ email: DRITA, studentId: besaId, route: 'tests' }))).toEqual(['Test for Group B'])
  })
})

describe('A child’s learning materials', () => {
  it('lists the child’s spaces and what is shared in them, apart from a sibling’s', async () => {
    const spaces = await get({ email: DRITA, studentId: artaId, route: 'materials/spaces' })
    expect(spaces.status).toBe(200)
    expect((spaces.body.data as { name: string }[]).map((space) => space.name)).toEqual(['Mathematics', 'Group A'])

    const materials = await get({ email: DRITA, studentId: artaId, route: `materials?space_kind=GROUP&space_id=${groupAId}` })
    expect(titles(materials)).toEqual(['Notes for Group A'])

    const sibling = await get({ email: DRITA, studentId: artaId, route: `materials?space_kind=GROUP&space_id=${groupBId}` })
    expect(sibling.status).toBe(404)
  })
})

describe('Who may read a child’s learning', () => {
  const routes = ['assignments', 'tests', 'materials/spaces']

  it('answers 404 for a child who isn’t linked to the guardian, a stranger’s child included', async () => {
    for (const route of routes) {
      expect((await get({ email: 'other@family.test', studentId: artaId, route })).status, route).toBe(404)
      expect((await get({ email: DRITA, studentId: strangerChildId, route })).status, route).toBe(404)
    }
  })

  it('refuses the owner and a student, who aren’t guardians', async () => {
    for (const route of routes) {
      expect((await get({ email: 'owner@oxford.test', studentId: artaId, route })).status, route).toBe(403)
      expect((await get({ email: 'student@oxford.test', studentId: artaId, route })).status, route).toBe(403)
    }
  })

  it('keeps a guardian out of the student and staff learning routes on their own account', async () => {
    const auth = await loginAs(DRITA)

    for (const path of ['assignments/mine', 'tests/mine', 'materials/spaces']) {
      expect((await request(app).get(`/api/organizations/${organizationId}/${path}`).set('Authorization', auth)).status, path).toBe(403)
    }
  })

  it('answers 404 once the guardian is unlinked from the child', async () => {
    await prisma.studentGuardian.deleteMany({ where: { student_id: artaId } })

    expect((await get({ email: DRITA, studentId: artaId, route: 'assignments' })).status).toBe(404)
  })
})
