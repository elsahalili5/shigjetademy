import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { addDays, toDate, toDay, toTime } from '@lib/calendar-day.ts'
import { createCourse, createOrganization, createUser, loginAs } from '../../../test/factories.ts'
import { sentEmails } from '../../../test/fake-mailer.ts'
import { ABSENCE_ALERT_DELAY_MS, sendAbsenceAlerts } from './absence-alerts.ts'

let organizationId: string
let groupId: string
let studentId: string
let motherMembershipId: string
let studentMembershipId: string

const today = () => toDay(new Date())

type AddMarkParams = {
  status?: 'PRESENT' | 'TARDY' | 'ABSENT'
  day?: string
  /** How long ago the mark was last changed */
  agoMs?: number
}

const addMark = async ({ status = 'ABSENT', day = today(), agoMs = ABSENCE_ALERT_DELAY_MS + 60_000 }: AddMarkParams = {}) => {
  const record = await prisma.attendanceRecord.create({ data: { group_id: groupId, student_id: studentId, date: toDate(day), start_time: toTime('17:00'), status } })
  await prisma.$executeRaw`UPDATE "AttendanceRecord" SET updated_at = ${new Date(Date.now() - agoMs)} WHERE id = ${record.id}::uuid`
  return record
}

const absenceNotifications = () => prisma.notification.findMany({ where: { type: 'ABSENCE' }, select: { membership_id: true, title: true, body: true, link: true } })

beforeEach(async () => {
  const owner = await createUser({ email: 'owner@oxford.test' })
  const mother = await createUser({ email: 'drita@parent.test', firstName: 'Drita' })
  const studentUser = await createUser({ email: 'alba@student.test', firstName: 'Alba' })
  const organization = await createOrganization({
    name: 'Oxford Academy',
    ownerId: owner.id,
    members: [
      { userId: mother.id, role: 'GUARDIAN' },
      { userId: studentUser.id, role: 'STUDENT' },
    ],
  })
  organizationId = organization.id
  const memberships = await prisma.membership.findMany({ where: { organization_id: organizationId }, select: { id: true, user_id: true } })
  motherMembershipId = memberships.find((membership) => membership.user_id === mother.id)?.id ?? ''
  studentMembershipId = memberships.find((membership) => membership.user_id === studentUser.id)?.id ?? ''
  await prisma.organization.update({ where: { id: organizationId }, data: { email: 'office@oxford.test' } })
  const course = await createCourse({ organizationId, name: 'English B2' })
  const year = await prisma.academicYear.create({ data: { organization_id: organizationId, name: '2026–27', start_date: new Date('2026-09-01'), end_date: new Date('2027-06-30'), is_current: true } })
  groupId = (await prisma.group.create({ data: { organization_id: organizationId, course_id: course.id, name: 'Group A', academic_year_id: year.id } })).id
  studentId = (await prisma.student.create({ data: { organization_id: organizationId, first_name: 'Alba', last_name: 'Krasniqi', student_number: 'STU-0001', user_id: studentUser.id } })).id
  await prisma.groupEnrolment.create({ data: { group_id: groupId, student_id: studentId, enrolled_on: new Date('2026-09-01') } })
  const motherRecord = await prisma.guardian.create({ data: { organization_id: organizationId, first_name: 'Drita', last_name: 'Krasniqi', user_id: mother.id } })
  const father = await prisma.guardian.create({ data: { organization_id: organizationId, first_name: 'Agim', last_name: 'Krasniqi', email: 'Agim@Parent.test' } })
  await prisma.studentGuardian.createMany({
    data: [
      { student_id: studentId, guardian_id: motherRecord.id, relationship: 'MOTHER' },
      { student_id: studentId, guardian_id: father.id, relationship: 'FATHER' },
    ],
  })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('telling parents about an absence', () => {
  it('tells each parent once, in the bell when they have a login and by email, and never the student', async () => {
    await addMark()

    expect(await sendAbsenceAlerts()).toBe(1)

    expect(await absenceNotifications()).toEqual([
      { membership_id: motherMembershipId, title: 'Absent: Alba', body: expect.stringMatching(/^Marked absent from Group A · English B2 on \w+, \d+ \w+ \d{4} at 17:00\.$/), link: `/dashboard/my-children/${studentId}?tab=progress` },
    ])
    expect(await prisma.notification.count({ where: { membership_id: studentMembershipId } })).toBe(0)
    expect(sentEmails().map((email) => [email.to, email.subject, email.replyTo]).sort()).toEqual([
      ['agim@parent.test', 'Alba was absent: Group A · English B2', 'office@oxford.test'],
      ['drita@parent.test', 'Alba was absent: Group A · English B2', 'office@oxford.test'],
    ])
    expect(sentEmails().find((email) => email.to === 'drita@parent.test')?.text).toContain('Hello Drita,')

    expect(await sendAbsenceAlerts()).toBe(0)
    expect(sentEmails()).toHaveLength(2)
  })

  it('waits a few minutes, so a mark put right straight away tells nobody', async () => {
    await addMark({ agoMs: 60_000 })
    await addMark({ status: 'PRESENT', day: addDays({ day: today(), days: -1 }) })

    expect(await sendAbsenceAlerts()).toBe(0)
    expect(sentEmails()).toEqual([])

    expect(await sendAbsenceAlerts({ now: new Date(Date.now() + ABSENCE_ALERT_DELAY_MS) })).toBe(1)
  })

  it('tells nobody about an absence from days ago, or when the school turned alerts off', async () => {
    await addMark({ day: addDays({ day: today(), days: -5 }) })
    expect(await sendAbsenceAlerts()).toBe(0)

    await prisma.organizationSettings.create({ data: { organization_id: organizationId, time_zone: 'Europe/Belgrade', absence_alerts_enabled: false } })
    await addMark()
    expect(await sendAbsenceAlerts()).toBe(0)
    expect(sentEmails()).toEqual([])
  })

  it('takes the alert back out of the bell when the lecturer changes the mark from absent', async () => {
    // Monday 9 November 2026, 17:30 in Belgrade, during the lesson
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-09T16:30:00.000Z'))
    await prisma.organizationSettings.create({ data: { organization_id: organizationId, time_zone: 'Europe/Belgrade' } })
    await prisma.groupMeeting.create({ data: { group_id: groupId, weekday: 'MONDAY', start_time: toTime('17:00'), end_time: toTime('18:30') } })
    const record = await prisma.attendanceRecord.create({ data: { group_id: groupId, student_id: studentId, date: toDate('2026-11-09'), start_time: toTime('17:00'), status: 'ABSENT', absence_alerted_at: new Date() } })
    await prisma.notification.create({ data: { organization_id: organizationId, membership_id: motherMembershipId, type: 'ABSENCE', title: 'Absent: Alba', body: 'Marked absent.', link: '/dashboard/my-children', source_id: record.id } })

    const response = await request(app)
      .put(`/api/organizations/${organizationId}/attendance/groups/${groupId}/2026-11-09/17:00/students/${studentId}`)
      .set('Authorization', await loginAs('owner@oxford.test'))
      .send({ status: 'TARDY' })

    expect(response.status, JSON.stringify(response.body)).toBe(200)
    expect(await absenceNotifications()).toEqual([])
  })
})
