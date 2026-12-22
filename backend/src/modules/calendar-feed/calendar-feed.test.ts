import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CalendarFeedLink } from '@shigjetademy/shared/calendar-feed'
import { app } from '../../app.ts'
import { toDate, toTime } from '@lib/calendar-day.ts'
import { prisma } from '@lib/prisma.ts'
import { createCourse, createOrganization, createUser, loginAs } from '../../../test/factories.ts'

let organizationId: string

type FeedEvent = {
  start: string
  summary: string
  description: string
}

const linkPath = () => `/api/organizations/${organizationId}/me/calendar-feed`

const createLink = async (email: string) => {
  const response = await request(app).post(linkPath()).set('Authorization', await loginAs(email))
  expect(response.status, JSON.stringify(response.body)).toBe(200)
  const { token } = response.body.data as CalendarFeedLink
  if (!token) throw new Error('No token')
  return token
}

/** The feed's events as start (UTC), summary and description, unfolded and unescaped enough to read */
const readFeed = async (token: string) => {
  const response = await request(app).get(`/api/calendar/${token}.ics`)
  expect(response.status).toBe(200)
  expect(response.headers['content-type']).toContain('text/calendar')
  const text = response.text.replace(/\r\n /g, '')
  return text
    .split('BEGIN:VEVENT')
    .slice(1)
    .map((block): FeedEvent => {
      const field = (name: string) => block.match(new RegExp(`\\r\\n${name}:(.*)\\r\\n`))?.[1] ?? ''
      return { start: field('DTSTART'), summary: field('SUMMARY'), description: field('DESCRIPTION').replace(/\\n/g, '\n') }
    })
}

const startsOn = (events: FeedEvent[], prefix: string) => events.filter((event) => event.start.startsWith(prefix))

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
  await prisma.organizationSettings.upsert({ where: { organization_id: organizationId }, create: { organization_id: organizationId, time_zone: 'Europe/Belgrade' }, update: { time_zone: 'Europe/Belgrade' } })
  const year = await prisma.academicYear.create({
    data: {
      organization_id: organizationId,
      name: '2026–27',
      start_date: toDate('2026-09-01'),
      end_date: toDate('2027-06-30'),
      is_current: true,
      terms: { create: [{ name: 'Autumn', start_date: toDate('2026-09-01'), end_date: toDate('2026-12-23') }] },
      holidays: { create: [{ name: 'Teachers’ day', start_date: toDate('2026-11-23'), end_date: toDate('2026-11-23') }] },
    },
    include: { terms: true },
  })
  const room = await prisma.room.create({ data: { location: { create: { organization_id: organizationId, name: 'Main campus', is_main: true } }, name: 'Room 4' } })
  const english = await createCourse({ organizationId, name: 'English B2' })
  const maths = await createCourse({ organizationId, name: 'Mathematics' })
  // English runs for the autumn term on Mondays; Maths has no term, so it runs all year on Wednesdays
  const groupA = await prisma.group.create({
    data: { organization_id: organizationId, course_id: english.id, name: 'Group A', academic_year_id: year.id, academic_term_id: year.terms[0]?.id, room_id: room.id, meetings: { create: [{ weekday: 'MONDAY', start_time: toTime('17:00'), end_time: toTime('18:30') }] } },
  })
  const groupB = await prisma.group.create({
    data: { organization_id: organizationId, course_id: maths.id, name: 'Group B', academic_year_id: year.id, meetings: { create: [{ weekday: 'WEDNESDAY', start_time: toTime('09:00'), end_time: toTime('10:00') }] } },
  })
  const groupC = await prisma.group.create({
    data: { organization_id: organizationId, course_id: maths.id, name: 'Group C', academic_year_id: year.id, meetings: { create: [{ weekday: 'FRIDAY', start_time: toTime('12:00'), end_time: toTime('13:00') }] } },
  })
  const arben = await prisma.lecturer.create({ data: { organization_id: organizationId, first_name: 'Arben', last_name: 'Hoxha', subjects: [], employment_type: 'FULL_TIME', user_id: users.arben.id } })
  const teuta = await prisma.lecturer.create({ data: { organization_id: organizationId, first_name: 'Teuta', last_name: 'Berisha', subjects: [], employment_type: 'FULL_TIME', user_id: users.teuta.id } })
  await prisma.groupLecturerAssignment.createMany({
    data: [
      { group_id: groupA.id, lecturer_id: arben.id, start_date: toDate('2026-09-01') },
      { group_id: groupB.id, lecturer_id: teuta.id, start_date: toDate('2026-09-01') },
    ],
  })
  // Arben covers Teuta's Maths on Wednesday 18 November
  await prisma.groupSubstitution.create({ data: { group_id: groupB.id, lecturer_id: arben.id, start_date: toDate('2026-11-18'), end_date: toDate('2026-11-18') } })
  // Monday 16 November's English moves to Tuesday morning
  await prisma.lessonReschedule.create({
    data: { group_id: groupA.id, original_date: toDate('2026-11-16'), original_start_time: toTime('17:00'), new_date: toDate('2026-11-17'), new_start_time: toTime('10:00'), new_end_time: toTime('11:30') },
  })

  const alba = await prisma.student.create({ data: { organization_id: organizationId, first_name: 'Alba', last_name: 'Krasniqi', student_number: 'STU-0001', user_id: users.alba.id } })
  await prisma.groupEnrolment.createMany({
    data: [
      { group_id: groupA.id, student_id: alba.id, enrolled_on: toDate('2026-09-01') },
      { group_id: groupB.id, student_id: alba.id, enrolled_on: toDate('2026-09-01') },
      // Left Group C, so its lessons stay out of her calendar
      { group_id: groupC.id, student_id: alba.id, enrolled_on: toDate('2026-09-01'), withdrawn_on: toDate('2026-10-01') },
    ],
  })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('calendar feeds', () => {
  it('gives a student their lessons in UTC, with the lecturer teaching that day, moved lessons where they now run, and no holidays', async () => {
    const events = await readFeed(await createLink('alba@oxford.test'))

    expect(startsOn(events, '20261109')).toEqual([{ start: '20261109T160000Z', summary: 'English B2 · Group A', description: 'Lecturer: Arben Hoxha' }])
    expect(startsOn(events, '20261116')).toEqual([])
    expect(startsOn(events, '20261117')).toEqual([{ start: '20261117T090000Z', summary: 'English B2 · Group A', description: 'Lecturer: Arben Hoxha\nMoved from 2026-11-16 17:00.' }])
    expect(startsOn(events, '20261123')).toEqual([])
    expect(startsOn(events, '20261111')[0]?.description).toBe('Lecturer: Teuta Berisha')
    expect(startsOn(events, '20261118')[0]?.description).toBe('Lecturer: Arben Hoxha')
    expect(events.some((event) => event.summary.includes('Group C'))).toBe(false)
  })

  it('reaches four weeks back, stops English at the end of its term and keeps Maths running through the school year', async () => {
    const events = await readFeed(await createLink('alba@oxford.test'))
    const english = events.filter((event) => event.summary.startsWith('English'))
    const maths = events.filter((event) => event.summary.startsWith('Mathematics'))

    // Still summer time in mid-October, so 09:00 is 07:00 UTC
    expect(events[0]?.start).toBe('20261014T070000Z')
    expect(english.at(-1)?.start).toBe('20261221T160000Z')
    expect(maths.at(-1)?.start).toBe('20270630T070000Z')
  })

  it('gives a lecturer the lessons they teach, the ones they cover marked as cover, and not the day someone covers theirs', async () => {
    const arben = await readFeed(await createLink('arben@oxford.test'))
    const teuta = await readFeed(await createLink('teuta@oxford.test'))

    expect(arben.filter((event) => event.summary.startsWith('Mathematics'))).toEqual([{ start: '20261118T080000Z', summary: 'Mathematics · Group B', description: 'You are covering this lesson.' }])
    expect(startsOn(arben, '20261109')).toHaveLength(1)
    expect(startsOn(teuta, '20261118')).toEqual([])
    expect(startsOn(teuta, '20261111')).toEqual([{ start: '20261111T080000Z', summary: 'Mathematics · Group B', description: '' }])
  })

  it('keeps one link per member until they reset it, and the old link stops working', async () => {
    const auth = await loginAs('alba@oxford.test')
    expect((await request(app).get(linkPath()).set('Authorization', auth)).body.data).toEqual({ token: null })

    const first = await createLink('alba@oxford.test')
    expect((await request(app).get(linkPath()).set('Authorization', auth)).body.data).toEqual({ token: first })

    const second = await createLink('alba@oxford.test')
    expect(second).not.toBe(first)
    expect((await request(app).get(`/api/calendar/${first}.ics`)).status).toBe(404)
    expect((await request(app).get(`/api/calendar/${second}.ics`)).status).toBe(200)
    expect((await request(app).get('/api/calendar/not-a-real-token-at-all-0000.ics')).status).toBe(404)
  })

  it('is only for students and lecturers', async () => {
    for (const email of ['owner@oxford.test', 'gent@oxford.test']) {
      expect((await request(app).post(linkPath()).set('Authorization', await loginAs(email))).status).toBe(403)
    }
  })

  it('stops when the member leaves or a private school is closed, but not over an overdue fee or for a suspended public school', async () => {
    const token = await createLink('alba@oxford.test')
    const feed = () => request(app).get(`/api/calendar/${token}.ics`)

    await prisma.student.updateMany({ where: { organization_id: organizationId }, data: { access_suspended_at: new Date() } })
    expect((await feed()).status).toBe(200)

    await prisma.organization.update({ where: { id: organizationId }, data: { status: 'SUSPENDED' } })
    expect((await feed()).status).toBe(404)
    await prisma.organization.update({ where: { id: organizationId }, data: { sector: 'PUBLIC' } })
    expect((await feed()).status).toBe(200)

    await prisma.membership.updateMany({ where: { organization_id: organizationId, role: 'STUDENT' }, data: { status: 'REMOVED' } })
    expect((await feed()).status).toBe(404)
  })
})
