import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReportCard } from '@shigjetademy/shared/grades'
import { app } from '../../app.ts'
import { toDate, toTime } from '@lib/calendar-day.ts'
import { prisma } from '@lib/prisma.ts'
import { createCourse, createOrganization, createUser, loginAs } from '../../../test/factories.ts'
import { sentEmails } from '../../../test/fake-mailer.ts'

let organizationId: string
let albaId: string
let drenId: string
let springTermId: string

const as = async (email: string, path: string) => request(app).get(`/api/organizations/${organizationId}${path}`).set('Authorization', await loginAs(email))

const cardOf = async (email: string, path: string) => {
  const response = await as(email, path)
  expect(response.status, JSON.stringify(response.body)).toBe(200)
  return response.body.data as ReportCard
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-10T11:00:00.000Z'))
  const users = {
    owner: await createUser({ email: 'owner@oxford.test' }),
    arben: await createUser({ email: 'arben@oxford.test' }),
    teuta: await createUser({ email: 'teuta@oxford.test' }),
    alba: await createUser({ email: 'alba@oxford.test' }),
    gent: await createUser({ email: 'gent@oxford.test' }),
  }
  const organization = await createOrganization({
    name: 'Oxford Academy',
    ownerId: users.owner.id,
    members: [
      { userId: users.arben.id, role: 'LECTURER' },
      { userId: users.teuta.id, role: 'LECTURER' },
      { userId: users.alba.id, role: 'STUDENT' },
      { userId: users.gent.id, role: 'GUARDIAN' },
    ],
  })
  organizationId = organization.id
  await prisma.organization.update({ where: { id: organizationId }, data: { phone: '+383 44 123 456', email: 'hello@oxford.test' } })
  await prisma.location.create({ data: { organization_id: organizationId, name: 'Main campus', address: 'Rruga Garibaldi 12', city: 'Prishtina', is_main: true } })
  const year = await prisma.academicYear.create({
    data: {
      organization_id: organizationId,
      name: '2026–27',
      start_date: toDate('2026-09-01'),
      end_date: toDate('2027-06-30'),
      is_current: true,
      terms: { create: [{ name: 'Autumn', start_date: toDate('2026-09-01'), end_date: toDate('2026-12-23') }, { name: 'Spring', start_date: toDate('2027-01-11'), end_date: toDate('2027-04-02') }] },
    },
    include: { terms: true },
  })
  springTermId = year.terms.find((term) => term.name === 'Spring')?.id ?? ''
  const english = await createCourse({ organizationId, name: 'English B2' })
  const maths = await createCourse({ organizationId, name: 'Mathematics' })
  const groupA = await prisma.group.create({ data: { organization_id: organizationId, course_id: english.id, name: 'Group A', academic_year_id: year.id } })
  const groupB = await prisma.group.create({ data: { organization_id: organizationId, course_id: maths.id, name: 'Group B', academic_year_id: year.id } })
  const arben = await prisma.lecturer.create({ data: { organization_id: organizationId, first_name: 'Arben', last_name: 'Hoxha', subjects: [], employment_type: 'FULL_TIME', user_id: users.arben.id } })
  await prisma.lecturer.create({ data: { organization_id: organizationId, first_name: 'Teuta', last_name: 'Berisha', subjects: [], employment_type: 'FULL_TIME', user_id: users.teuta.id } })
  await prisma.groupLecturerAssignment.create({ data: { group_id: groupA.id, lecturer_id: arben.id, start_date: toDate('2026-09-01') } })

  albaId = (await prisma.student.create({ data: { organization_id: organizationId, first_name: 'Alba', last_name: 'Krasniqi', student_number: 'STU-0001', date_of_birth: toDate('2012-03-14'), user_id: users.alba.id } })).id
  drenId = (await prisma.student.create({ data: { organization_id: organizationId, first_name: 'Dren', last_name: 'Gashi', student_number: 'STU-0002' } })).id
  const gent = await prisma.guardian.create({ data: { organization_id: organizationId, first_name: 'Gent', last_name: 'Krasniqi', email: 'gent@oxford.test', user_id: users.gent.id } })
  await prisma.studentGuardian.create({ data: { student_id: albaId, guardian_id: gent.id, relationship: 'FATHER' } })
  for (const group of [groupA, groupB]) {
    await prisma.groupEnrolment.createMany({ data: [albaId, drenId].map((studentId) => ({ group_id: group.id, student_id: studentId, enrolled_on: toDate('2026-09-01') })) })
  }

  const author = await prisma.membership.findFirstOrThrow({ where: { organization_id: organizationId, role: 'LECTURER', user_id: users.arben.id } })
  const assignment = (title: string, dueAt: string, maxPoints: number) =>
    prisma.assignment.create({ data: { organization_id: organizationId, group_id: groupA.id, author_membership_id: author.id, title, instructions: 'Write it.', due_at: new Date(dueAt), max_points: maxPoints } })
  const essay = await assignment('Essay', '2026-10-01T18:00:00.000Z', 20)
  await assignment('Reading log', '2026-10-15T18:00:00.000Z', 10)
  const lastYear = await assignment('Last year’s essay', '2026-02-01T18:00:00.000Z', 20)
  await prisma.assignmentSubmission.create({ data: { organization_id: organizationId, assignment_id: essay.id, student_id: albaId, text: 'Mine', submitted_at: new Date('2026-09-30T10:00:00.000Z'), points: 15, marked_at: new Date('2026-10-03T10:00:00.000Z') } })
  await prisma.assignmentSubmission.create({ data: { organization_id: organizationId, assignment_id: lastYear.id, student_id: albaId, text: 'Old', submitted_at: new Date('2026-01-30T10:00:00.000Z'), points: 0, marked_at: new Date('2026-02-03T10:00:00.000Z') } })
  const test = await prisma.test.create({ data: { organization_id: organizationId, group_id: groupB.id, author_membership_id: author.id, title: 'Fractions', held_at: new Date('2026-10-20T09:00:00.000Z'), max_points: 40 } })
  await prisma.testResult.create({ data: { organization_id: organizationId, test_id: test.id, student_id: albaId, points: 30, recorded_at: new Date('2026-10-21T09:00:00.000Z') } })

  const mark = (groupId: string, day: string, status: 'PRESENT' | 'TARDY' | 'ABSENT') => ({ group_id: groupId, student_id: albaId, date: toDate(day), start_time: toTime('17:00'), status })
  await prisma.attendanceRecord.createMany({
    data: [mark(groupA.id, '2026-10-05', 'PRESENT'), mark(groupA.id, '2026-10-07', 'TARDY'), mark(groupA.id, '2026-10-12', 'ABSENT'), mark(groupA.id, '2026-02-02', 'ABSENT'), mark(groupB.id, '2026-10-06', 'PRESENT')],
  })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('report cards', () => {
  it('shows each group’s lecturer, average, marked and missing work and attendance in the term, with the school’s letterhead', async () => {
    const card = await cardOf('owner@oxford.test', `/grades/students/${albaId}/report-card`)

    expect(card).toMatchObject({
      term: { name: 'Autumn', year_name: '2026–27' },
      organization: { name: 'Oxford Academy', address: 'Rruga Garibaldi 12, Prishtina', phone: '+383 44 123 456', email: 'hello@oxford.test' },
      student: { first_name: 'Alba', last_name: 'Krasniqi', student_number: 'STU-0001', date_of_birth: '2012-03-14' },
      average: { points: 45, max_points: 60, percent: 75 },
      attendance: { present: 2, tardy: 1, absent: 1, rate: 75 },
      issued_on: '2026-11-10',
    })
    expect(card.groups.map((group) => [group.group.course_name, group.lecturer_name, group.average?.percent, group.marked_count, group.missing_count, group.attendance.rate])).toEqual([
      ['English B2', 'Arben Hoxha', 75, 1, 1, 67],
      ['Mathematics', null, 75, 1, 0, 100],
    ])
  })

  it('covers the term asked for', async () => {
    const card = await cardOf('owner@oxford.test', `/grades/students/${albaId}/report-card?term_id=${springTermId}`)

    expect(card.term?.name).toBe('Spring')
    expect(card.average).toBeNull()
    expect(card.attendance).toEqual({ present: 0, tardy: 0, absent: 0, rate: null })
  })

  it('gives the student their own card and a parent their child’s, the same as staff see', async () => {
    const staff = await cardOf('owner@oxford.test', `/grades/students/${albaId}/report-card`)

    expect(await cardOf('alba@oxford.test', '/me/report-card')).toEqual(staff)
    expect(await cardOf('gent@oxford.test', `/me/children/${albaId}/report-card`)).toEqual(staff)
  })

  it('shows a lecturer only the groups they teach the student, and keeps the card from everyone else', async () => {
    const arben = await cardOf('arben@oxford.test', `/grades/students/${albaId}/report-card`)

    expect(arben.groups.map((group) => group.group.course_name)).toEqual(['English B2'])
    expect((await as('teuta@oxford.test', `/grades/students/${albaId}/report-card`)).status).toBe(404)
    expect((await as('gent@oxford.test', `/me/children/${drenId}/report-card`)).status).toBe(404)
    expect((await as('alba@oxford.test', `/grades/students/${drenId}/report-card`)).status).toBe(403)
    expect((await as('owner@oxford.test', '/me/report-card')).status).toBe(403)
  })
})

describe('certificates of completion', () => {
  const groupIdOf = async (name: string) => (await prisma.group.findFirstOrThrow({ where: { organization_id: organizationId, name }, select: { id: true } })).id

  it('names the course, level, dates, lecturer and director, with attendance and the average over the whole course', async () => {
    const groupId = await groupIdOf('Group A')

    const response = await as('owner@oxford.test', `/grades/students/${albaId}/certificates/${groupId}`)

    expect(response.status, JSON.stringify(response.body)).toBe(200)
    expect(response.body.data).toEqual({
      organization: { name: 'Oxford Academy', address: 'Rruga Garibaldi 12, Prishtina' },
      student: { id: albaId, first_name: 'Alba', last_name: 'Krasniqi', student_number: 'STU-0001' },
      course: { name: 'English B2', level: expect.any(String) },
      group: { id: groupId, name: 'Group A' },
      started_on: '2026-09-01',
      // The school year ends in June, so a certificate printed now carries today
      finished_on: '2026-11-10',
      lecturer_name: 'Arben Hoxha',
      director_name: 'Test User',
      attendance_percent: 50,
      average_percent: 38,
      issued_on: '2026-11-10',
      certificate_number: expect.stringMatching(/^SH-[0-9A-F]{8}$/),
      issued_at: null,
    })
    const again = await as('owner@oxford.test', `/grades/students/${albaId}/certificates/${groupId}`)
    expect(again.body.data.certificate_number).toBe(response.body.data.certificate_number)
    const dren = await as('owner@oxford.test', `/grades/students/${drenId}/certificates/${groupId}`)
    expect(dren.body.data.certificate_number).not.toBe(response.body.data.certificate_number)
  })

  it('lets a lecturer print one for their own group only, and never a student or parent', async () => {
    const groupA = await groupIdOf('Group A')
    const groupB = await groupIdOf('Group B')

    expect((await as('arben@oxford.test', `/grades/students/${albaId}/certificates/${groupA}`)).status).toBe(200)
    expect((await as('arben@oxford.test', `/grades/students/${albaId}/certificates/${groupB}`)).status).toBe(404)
    expect((await as('teuta@oxford.test', `/grades/students/${albaId}/certificates/${groupA}`)).status).toBe(404)
    expect((await as('alba@oxford.test', `/grades/students/${albaId}/certificates/${groupA}`)).status).toBe(403)
    expect((await as('gent@oxford.test', `/grades/students/${albaId}/certificates/${groupA}`)).status).toBe(403)
    expect((await as('owner@oxford.test', `/grades/students/${albaId}/certificates/not-an-id`)).status).toBe(400)
  })
})

describe('issuing a certificate to the student', () => {
  const groupIdOf = async (name: string) => (await prisma.group.findFirstOrThrow({ where: { organization_id: organizationId, name }, select: { id: true } })).id

  const issue = async (email: string, studentId: string, groupId: string) =>
    request(app).post(`/api/organizations/${organizationId}/grades/students/${studentId}/certificates/${groupId}/issue`).set('Authorization', await loginAs(email))

  it('keeps it as issued, shows it to the student and their parent, and tells both in the bell and by email once', async () => {
    const groupId = await groupIdOf('Group A')

    const first = await issue('owner@oxford.test', albaId, groupId)

    expect(first.status, JSON.stringify(first.body)).toBe(201)
    expect(first.body.data).toMatchObject({ is_first_issue: true })
    expect((await as('owner@oxford.test', `/grades/students/${albaId}/certificates/${groupId}`)).body.data.issued_at).toBe(first.body.data.issued_at)
    const mine = (await as('alba@oxford.test', '/me/certificates')).body.data
    expect(mine).toEqual([{ id: expect.any(String), issued_at: first.body.data.issued_at, certificate: expect.objectContaining({ course: expect.objectContaining({ name: 'English B2' }), attendance_percent: 50 }) }])
    expect((await as('gent@oxford.test', `/me/children/${albaId}/certificates`)).body.data).toHaveLength(1)

    const notifications = await prisma.notification.findMany({ where: { type: 'CERTIFICATE_ISSUED' }, select: { link: true, title: true }, orderBy: { link: 'asc' } })
    expect(notifications).toEqual([
      { link: '/dashboard/my-certificates', title: 'Certificate: English B2' },
      { link: `/dashboard/my-children/${albaId}?tab=certificates`, title: 'Certificate: English B2' },
    ])
    expect(sentEmails().map((email) => [email.to, email.subject]).toSorted()).toEqual([
      ['alba@oxford.test', 'Your certificate for English B2'],
      ['gent@oxford.test', 'Alba’s certificate for English B2'],
    ])
    expect(await prisma.activityLog.count({ where: { action: 'CERTIFICATE_ISSUED', subject_name: 'Alba Krasniqi · English B2' } })).toBe(1)

    // Issuing again updates what it says, and tells nobody twice
    const again = await issue('owner@oxford.test', albaId, groupId)
    expect(again.status).toBe(200)
    expect(again.body.data).toEqual({ issued_at: first.body.data.issued_at, is_first_issue: false })
    expect(sentEmails()).toHaveLength(2)
    expect(await prisma.notification.count({ where: { type: 'CERTIFICATE_ISSUED' } })).toBe(2)
  })

  it('keeps the issued wording when the grades change later, until it is issued again', async () => {
    const groupId = await groupIdOf('Group A')
    await issue('owner@oxford.test', albaId, groupId)
    await prisma.attendanceRecord.deleteMany({ where: { student_id: albaId } })

    expect((await as('alba@oxford.test', '/me/certificates')).body.data[0].certificate.attendance_percent).toBe(50)
    await issue('owner@oxford.test', albaId, groupId)
    expect((await as('alba@oxford.test', '/me/certificates')).body.data[0].certificate.attendance_percent).toBeNull()
  })

  it('lets only the school issue, a lecturer for their own group, and shows a student only their own', async () => {
    const groupA = await groupIdOf('Group A')

    expect((await issue('alba@oxford.test', albaId, groupA)).status).toBe(403)
    expect((await issue('gent@oxford.test', albaId, groupA)).status).toBe(403)
    expect((await issue('teuta@oxford.test', albaId, groupA)).status).toBe(404)
    expect((await issue('arben@oxford.test', drenId, groupA)).status).toBe(201)

    expect((await as('alba@oxford.test', '/me/certificates')).body.data).toEqual([])
    expect((await as('gent@oxford.test', `/me/children/${drenId}/certificates`)).status).toBe(404)
  })

  it('lists the student’s groups on their page with which certificates were issued, only for the school', async () => {
    const groupA = await groupIdOf('Group A')
    const groupB = await groupIdOf('Group B')
    await issue('owner@oxford.test', albaId, groupA)

    const owner = await as('owner@oxford.test', `/grades/students/${albaId}/certificates`)
    expect(owner.status).toBe(200)
    expect(owner.body.data.map((row: { group: { id: string }; issued_at: string | null }) => [row.group.id, row.issued_at !== null]).toSorted()).toEqual([[groupA, true], [groupB, false]].toSorted())
    // A lecturer sees only their own group
    expect((await as('arben@oxford.test', `/grades/students/${albaId}/certificates`)).body.data.map((row: { group: { id: string } }) => row.group.id)).toEqual([groupA])
    expect((await as('alba@oxford.test', `/grades/students/${albaId}/certificates`)).status).toBe(403)
  })
})
