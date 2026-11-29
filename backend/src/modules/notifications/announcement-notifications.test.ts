import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AnnouncementDetail } from '@shigjetademy/shared/announcements'
import type { NotificationItem } from '@shigjetademy/shared/notifications'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createCourse, createOrganization, createUser, loginAs } from '../../../test/factories.ts'
import { createNotifications } from './create-notifications.ts'
import { sweepScheduledAnnouncements } from './announcement-sweep.ts'

// Delegates to the real insert unless a test makes it fail
vi.mock('./create-notifications.ts', async (importOriginal) => {
  const original = await importOriginal<typeof import('./create-notifications.ts')>()
  return { ...original, createNotifications: vi.fn(original.createNotifications) }
})

type MemberKey = 'owner' | 'admin' | 'arben' | 'teuta' | 'lola' | 'alba' | 'besa' | 'cara' | 'dino' | 'gent' | 'gina' | 'gita' | 'gigi'

const ROLE_OF: Record<MemberKey, 'OWNER' | 'ADMIN' | 'LECTURER' | 'STUDENT' | 'GUARDIAN'> = {
  owner: 'OWNER',
  admin: 'ADMIN',
  arben: 'LECTURER',
  teuta: 'LECTURER',
  lola: 'LECTURER',
  alba: 'STUDENT',
  besa: 'STUDENT',
  cara: 'STUDENT',
  dino: 'STUDENT',
  gent: 'GUARDIAN',
  gina: 'GUARDIAN',
  gita: 'GUARDIAN',
  gigi: 'GUARDIAN',
}

const MEMBER_KEYS = Object.keys(ROLE_OF) as MemberKey[]

const emailOf = (key: MemberKey) => `${key}@oxford.test`

const ONE_HOUR_MS = 3_600_000

let organizationId: string
let yllkaOrganizationId: string
let mathId: string
let physicsId: string
let yearId: string
let groupAId: string
let groupBId: string
const membershipIds = {} as Record<MemberKey, string>
const tokens = new Map<MemberKey, string>()

const base = () => `/api/organizations/${organizationId}/announcements`

const authed = async (key: MemberKey) => {
  const cached = tokens.get(key)
  if (cached) return cached
  const token = await loginAs(emailOf(key))
  tokens.set(key, token)
  return token
}

type AudienceBody = { audience_kind: 'SCHOOL' } | { audience_kind: 'ROLE'; audience_role: 'STUDENT' | 'GUARDIAN' | 'LECTURER' } | { audience_kind: 'COURSE'; course_id: string } | { audience_kind: 'GROUP'; group_id: string }

const WHOLE_SCHOOL = { audience_kind: 'SCHOOL' } as const

const toGroup = (group_id: string) => ({ audience_kind: 'GROUP', group_id }) as const

const toCourse = (course_id: string) => ({ audience_kind: 'COURSE', course_id }) as const

const bodyOf = (audience: AudienceBody, overrides: object = {}) => ({ title: 'Parents evening', body: 'Join us on Friday at 18:00.', ...audience, publish_mode: 'NOW', ...overrides })

const send = async ({ key, audience, overrides }: { key: MemberKey; audience: AudienceBody; overrides?: object }) =>
  request(app).post(base()).set('Authorization', await authed(key)).send(bodyOf(audience, overrides))

const publish = async ({ key, audience, overrides }: { key: MemberKey; audience: AudienceBody; overrides?: object }) => {
  const response = await send({ key, audience, overrides })
  expect(response.status, JSON.stringify(response.body)).toBe(201)
  return response.body.data as AnnouncementDetail
}

const edit = async ({ key, id, audience, overrides }: { key: MemberKey; id: string; audience: AudienceBody; overrides?: object }) => {
  const response = await request(app).put(`${base()}/${id}`).set('Authorization', await authed(key)).send(bodyOf(audience, overrides))
  expect(response.status, JSON.stringify(response.body)).toBe(200)
  return response.body.data as AnnouncementDetail
}

const keyOfMembership = (membershipId: string | null) => MEMBER_KEYS.find((key) => membershipIds[key] === membershipId)

/** Who holds a notification of the announcement, from the database (one row per person is asserted separately) */
const notifiedKeys = async (announcementId: string) => {
  const rows = await prisma.notification.findMany({ where: { type: 'ANNOUNCEMENT', source_id: announcementId } })
  return rows.flatMap((row) => keyOfMembership(row.membership_id) ?? []).sort()
}

/** Who the announcements API shows it to as unread: with a single announcement, exactly the people it is addressed to */
const readerKeys = async () => {
  const keys: MemberKey[] = []
  // Dino's membership is removed, so he can't open anything
  for (const key of MEMBER_KEYS.filter((member) => member !== 'dino')) {
    const response = await request(app).get(`${base()}/unread-count`).set('Authorization', await authed(key))
    if (response.body.data.unread_count > 0) keys.push(key)
  }
  return keys.sort()
}

const countOf = (announcementId: string) => prisma.notification.count({ where: { type: 'ANNOUNCEMENT', source_id: announcementId } })

const notifiedAtOf = async (announcementId: string) => (await prisma.announcement.findUniqueOrThrow({ where: { id: announcementId } })).notified_at

type AddScheduledParams = {
  audience?: AudienceBody
  publishAt: Date
  status?: 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED'
  notifiedAt?: Date | null
  title?: string
}

/** An announcement written straight to the database, so a test controls the clock */
const addAnnouncement = async ({ audience = WHOLE_SCHOOL, publishAt, status = 'SCHEDULED', notifiedAt = null, title = 'Scheduled notice' }: AddScheduledParams) =>
  prisma.announcement.create({
    data: {
      organization_id: organizationId,
      author_membership_id: membershipIds.owner,
      title,
      body: 'Details follow.',
      audience_kind: audience.audience_kind,
      audience_role: 'audience_role' in audience ? audience.audience_role : null,
      course_id: 'course_id' in audience ? audience.course_id : null,
      group_id: 'group_id' in audience ? audience.group_id : null,
      status,
      publish_at: status === 'DRAFT' ? null : publishAt,
      notified_at: notifiedAt,
    },
  })

// The school: owner, admin and everyone below; Dino's membership is removed
const EVERYONE_BUT_OWNER_AND_REMOVED: MemberKey[] = ['admin', 'alba', 'arben', 'besa', 'cara', 'gent', 'gigi', 'gina', 'gita', 'lola', 'teuta']

beforeEach(async () => {
  tokens.clear()
  vi.mocked(createNotifications).mockClear()
  const users = {} as Record<MemberKey, { id: string }>
  for (const key of MEMBER_KEYS) {
    users[key] = await createUser({ email: emailOf(key) })
  }
  const outsider = await createUser({ email: 'owner@yllka.test' })
  const organization = await createOrganization({
    name: 'Oxford Academy',
    ownerId: users.owner.id,
    members: MEMBER_KEYS.filter((key) => key !== 'owner').map((key) => ({ userId: users[key].id, role: ROLE_OF[key] })),
  })
  organizationId = organization.id
  // Alba is in another school as well
  yllkaOrganizationId = (await createOrganization({ name: 'Yllka Kindergarten', ownerId: outsider.id, members: [{ userId: users.alba.id, role: 'STUDENT' }] })).id
  for (const membership of await prisma.membership.findMany({ where: { organization_id: organizationId } })) {
    const key = MEMBER_KEYS.find((candidate) => users[candidate].id === membership.user_id)
    if (key) membershipIds[key] = membership.id
  }
  await prisma.membership.update({ where: { id: membershipIds.dino }, data: { status: 'REMOVED' } })
  mathId = (await createCourse({ organizationId, name: 'Mathematics' })).id
  physicsId = (await createCourse({ organizationId, name: 'Physics' })).id
  yearId = (await prisma.academicYear.create({ data: { organization_id: organizationId, name: '2026–27', start_date: new Date('2026-09-01'), end_date: new Date('2027-06-30'), is_current: true } })).id
  const lecturerOf = async (key: MemberKey) =>
    (await prisma.lecturer.create({ data: { organization_id: organizationId, first_name: key, last_name: 'Person', employment_type: 'FULL_TIME', user_id: users[key].id } })).id
  const arbenId = await lecturerOf('arben')
  const teutaId = await lecturerOf('teuta')
  await lecturerOf('lola')
  const studentOf = async (key: MemberKey, number: string) =>
    (await prisma.student.create({ data: { organization_id: organizationId, first_name: key, last_name: 'Person', student_number: number, user_id: users[key].id } })).id
  const albaId = await studentOf('alba', 'STU-1')
  const besaId = await studentOf('besa', 'STU-2')
  const caraId = await studentOf('cara', 'STU-3')
  const dinoId = await studentOf('dino', 'STU-4')
  // Gent is Alba's guardian, Gina Besa's, Gita Cara's; Gigi has no child
  for (const [guardianKey, studentId] of [['gent', albaId], ['gina', besaId], ['gita', caraId]] as const) {
    await prisma.guardian.create({ data: { organization_id: organizationId, first_name: guardianKey, last_name: 'Person', user_id: users[guardianKey].id, students: { create: [{ student_id: studentId, relationship: 'MOTHER' }] } } })
  }
  await prisma.guardian.create({ data: { organization_id: organizationId, first_name: 'Gigi', last_name: 'Person', user_id: users.gigi.id } })
  const addGroup = async ({ name, courseId, lecturerId }: { name: string; courseId: string; lecturerId: string }) => {
    const group = await prisma.group.create({ data: { organization_id: organizationId, course_id: courseId, name, academic_year_id: yearId } })
    await prisma.groupLecturerAssignment.create({ data: { group_id: group.id, lecturer_id: lecturerId, start_date: new Date('2020-01-01'), end_date: null } })
    return group.id
  }
  // Mathematics: group A (Arben: Alba, Dino whose membership is removed, Cara withdrawn) and group B (Teuta: Besa)
  groupAId = await addGroup({ name: 'Group A', courseId: mathId, lecturerId: arbenId })
  groupBId = await addGroup({ name: 'Group B', courseId: mathId, lecturerId: teutaId })
  for (const [groupId, studentId] of [[groupAId, albaId], [groupAId, dinoId], [groupAId, caraId], [groupBId, besaId]] as const) {
    await prisma.groupEnrolment.create({ data: { group_id: groupId, student_id: studentId, enrolled_on: new Date('2020-01-01') } })
  }
  await prisma.groupEnrolment.updateMany({ where: { group_id: groupAId, student_id: caraId }, data: { withdrawn_on: new Date('2026-01-01') } })
})

describe('publishing now', () => {
  it('notifies every active member but the author for a school-wide announcement, and stamps notified_at', async () => {
    const announcement = await publish({ key: 'owner', audience: WHOLE_SCHOOL })

    expect(await notifiedKeys(announcement.id)).toEqual(EVERYONE_BUT_OWNER_AND_REMOVED)
    expect(await notifiedAtOf(announcement.id)).toBeInstanceOf(Date)
  })

  it.each([
    ['the owner', 'owner', ['ADMIN', 'GUARDIAN', 'LECTURER', 'STUDENT']],
    ['an admin', 'admin', ['GUARDIAN', 'LECTURER', 'OWNER', 'STUDENT']],
  ] as const)('reaches the other four roles and not the author when %s writes to the school', async (_name, key, roles) => {
    const announcement = await publish({ key, audience: WHOLE_SCHOOL })

    const notified = await notifiedKeys(announcement.id)
    expect(notified).not.toContain(key)
    expect([...new Set(notified.map((member) => ROLE_OF[member]))].sort()).toEqual(roles)
  })

  it.each([
    ['guardians', { audience_kind: 'ROLE', audience_role: 'GUARDIAN' }, ['gent', 'gigi', 'gina', 'gita']],
    ['lecturers', { audience_kind: 'ROLE', audience_role: 'LECTURER' }, ['arben', 'lola', 'teuta']],
    ['students', { audience_kind: 'ROLE', audience_role: 'STUDENT' }, ['alba', 'besa', 'cara']],
  ] as const)('reaches only %s for a role audience', async (_name, audience, expected) => {
    const announcement = await publish({ key: 'admin', audience })

    expect(await notifiedKeys(announcement.id)).toEqual(expected)
  })

  it.each([
    ['a group, from staff', 'owner', () => toGroup(groupAId), ['alba', 'arben', 'gent']],
    ['a group, from its lecturer', 'arben', () => toGroup(groupAId), ['alba', 'gent']],
    ['another group', 'admin', () => toGroup(groupBId), ['besa', 'gina', 'teuta']],
    ['a course, from staff', 'owner', () => toCourse(mathId), ['alba', 'arben', 'besa', 'gent', 'gina', 'teuta']],
    ['a course, from a lecturer who teaches in it', 'arben', () => toCourse(mathId), ['alba', 'besa', 'gent', 'gina', 'teuta']],
    ['a course nobody takes', 'admin', () => toCourse(physicsId), []],
  ] as const)('reaches exactly the readers of %s', async (_name, key, audience, expected) => {
    const announcement = await publish({ key, audience: audience() })

    const notified = await notifiedKeys(announcement.id)
    expect(notified).toEqual(expected)
    // Everyone who can read it as addressed to them was notified, and nobody else
    expect(await readerKeys()).toEqual(notified)
  })

  it('matches the readers of a school-wide announcement', async () => {
    const announcement = await publish({ key: 'admin', audience: WHOLE_SCHOOL })

    expect(await readerKeys()).toEqual(await notifiedKeys(announcement.id))
  })

  it('gives each person one notification with the title, an excerpt and the announcements page', async () => {
    const longBody = `${'Line one\n\n'.repeat(30)}end`
    await publish({ key: 'owner', audience: toGroup(groupAId), overrides: { body: longBody } })

    const response = await request(app).get(`/api/organizations/${organizationId}/notifications`).set('Authorization', await authed('alba'))
    const [item] = (response.body.data as NotificationItem[]).filter((candidate) => candidate.type === 'ANNOUNCEMENT')
    expect(item).toMatchObject({ title: 'New announcement: Parents evening', link: '/dashboard/announcements', read_at: null })
    expect(item.body).toHaveLength(140)
    expect(item.body.endsWith('…')).toBe(true)
    expect(item.body).not.toContain('\n')
  })

  it('keeps a short body whole', async () => {
    await publish({ key: 'owner', audience: toGroup(groupAId) })

    const [row] = await prisma.notification.findMany({ where: { type: 'ANNOUNCEMENT' }, take: 1 })
    expect(row.body).toBe('Join us on Friday at 18:00.')
  })

  it('shows nothing to the same person in another school', async () => {
    await publish({ key: 'owner', audience: WHOLE_SCHOOL })

    const response = await request(app).get(`/api/organizations/${yllkaOrganizationId}/notifications`).set('Authorization', await authed('alba'))
    expect(response.status).toBe(200)
    expect(response.body.data).toEqual([])
    expect(await prisma.notification.count({ where: { organization_id: yllkaOrganizationId } })).toBe(0)
  })

  it('leaves no announcement behind when the notifications fail', async () => {
    vi.mocked(createNotifications).mockRejectedValueOnce(new Error('insert failed'))

    const response = await send({ key: 'owner', audience: WHOLE_SCHOOL })

    expect(response.status).toBe(500)
    expect(await prisma.announcement.count()).toBe(0)
    expect(await prisma.notification.count()).toBe(0)
  })
})

describe('drafts and scheduled announcements', () => {
  it('notifies nobody for a draft and leaves notified_at empty', async () => {
    const draft = await publish({ key: 'owner', audience: WHOLE_SCHOOL, overrides: { publish_mode: 'DRAFT' } })

    expect(await countOf(draft.id)).toBe(0)
    expect(await notifiedAtOf(draft.id)).toBeNull()
    expect(await sweepScheduledAnnouncements({ now: new Date(Date.now() + 10 * ONE_HOUR_MS) })).toBe(0)
  })

  it('notifies a draft once when it is published now', async () => {
    const draft = await publish({ key: 'owner', audience: toGroup(groupAId), overrides: { publish_mode: 'DRAFT' } })

    await edit({ key: 'owner', id: draft.id, audience: toGroup(groupAId), overrides: { publish_mode: 'NOW' } })

    expect(await notifiedKeys(draft.id)).toEqual(['alba', 'arben', 'gent'])
    expect(await notifiedAtOf(draft.id)).toBeInstanceOf(Date)
  })

  it('notifies nobody at creation of a scheduled one, and everybody once the sweep finds it due', async () => {
    const publishAt = new Date(Date.now() + ONE_HOUR_MS)
    const scheduled = await publish({ key: 'owner', audience: WHOLE_SCHOOL, overrides: { publish_mode: 'SCHEDULED', publish_at: publishAt.toISOString() } })

    expect(await countOf(scheduled.id)).toBe(0)
    expect(await notifiedAtOf(scheduled.id)).toBeNull()
    expect(await sweepScheduledAnnouncements({ now: new Date(publishAt.getTime() - 1) })).toBe(0)
    expect(await countOf(scheduled.id)).toBe(0)
    expect(await sweepScheduledAnnouncements({ now: publishAt })).toBe(1)
    expect(await notifiedKeys(scheduled.id)).toEqual(EVERYONE_BUT_OWNER_AND_REMOVED)
    expect(await notifiedAtOf(scheduled.id)).toEqual(publishAt)
    expect(await sweepScheduledAnnouncements({ now: new Date(publishAt.getTime() + ONE_HOUR_MS) })).toBe(0)
    expect(await countOf(scheduled.id)).toBe(EVERYONE_BUT_OWNER_AND_REMOVED.length)
  })

  it('notifies a draft that gets scheduled once the sweep finds it due', async () => {
    const publishAt = new Date(Date.now() + ONE_HOUR_MS)
    const draft = await publish({ key: 'owner', audience: toGroup(groupAId), overrides: { publish_mode: 'DRAFT' } })
    await edit({ key: 'owner', id: draft.id, audience: toGroup(groupAId), overrides: { publish_mode: 'SCHEDULED', publish_at: publishAt.toISOString() } })

    expect(await countOf(draft.id)).toBe(0)
    expect(await sweepScheduledAnnouncements({ now: publishAt })).toBe(1)
    expect(await notifiedKeys(draft.id)).toEqual(['alba', 'arben', 'gent'])
  })

  it('uses the audience it has when the sweep runs, not the one it was scheduled with', async () => {
    const publishAt = new Date(Date.now() + ONE_HOUR_MS)
    const scheduled = await publish({ key: 'owner', audience: toGroup(groupAId), overrides: { publish_mode: 'SCHEDULED', publish_at: publishAt.toISOString() } })
    await edit({ key: 'owner', id: scheduled.id, audience: toGroup(groupBId), overrides: { publish_mode: 'SCHEDULED', publish_at: new Date(publishAt.getTime() + ONE_HOUR_MS).toISOString() } })

    expect(await countOf(scheduled.id)).toBe(0)
    expect(await sweepScheduledAnnouncements({ now: new Date(publishAt.getTime() + ONE_HOUR_MS) })).toBe(1)
    expect(await notifiedKeys(scheduled.id)).toEqual(['besa', 'gina', 'teuta'])
  })

  it('notifies a scheduled one once when it is published now instead, and the sweep then skips it', async () => {
    const publishAt = new Date(Date.now() + ONE_HOUR_MS)
    const scheduled = await publish({ key: 'owner', audience: toGroup(groupAId), overrides: { publish_mode: 'SCHEDULED', publish_at: publishAt.toISOString() } })

    await edit({ key: 'owner', id: scheduled.id, audience: toGroup(groupAId), overrides: { publish_mode: 'NOW' } })

    expect(await notifiedKeys(scheduled.id)).toEqual(['alba', 'arben', 'gent'])
    expect(await sweepScheduledAnnouncements({ now: new Date(publishAt.getTime() + ONE_HOUR_MS) })).toBe(0)
    expect(await countOf(scheduled.id)).toBe(3)
  })

  it('notifies nobody for a scheduled announcement whose group or course was archived before it came due', async () => {
    const publishAt = new Date(Date.now() + ONE_HOUR_MS)
    const forGroup = await publish({ key: 'owner', audience: toGroup(groupAId), overrides: { publish_mode: 'SCHEDULED', publish_at: publishAt.toISOString() } })
    const forCourse = await publish({ key: 'owner', audience: toCourse(mathId), overrides: { publish_mode: 'SCHEDULED', publish_at: publishAt.toISOString() } })
    await prisma.group.update({ where: { id: groupAId }, data: { status: 'ARCHIVED' } })
    await prisma.course.update({ where: { id: mathId }, data: { status: 'ARCHIVED' } })

    expect(await sweepScheduledAnnouncements({ now: publishAt })).toBe(2)

    expect(await countOf(forGroup.id)).toBe(0)
    expect(await countOf(forCourse.id)).toBe(0)
  })
})

describe('editing and archiving', () => {
  it('does not notify again when a notified announcement is edited', async () => {
    const announcement = await publish({ key: 'owner', audience: toGroup(groupAId) })

    const edited = await edit({ key: 'owner', id: announcement.id, audience: toGroup(groupAId), overrides: { title: 'Parents evening moved', publish_mode: undefined } })

    expect(edited.edited_at).not.toBeNull()
    expect(await notifiedKeys(announcement.id)).toEqual(['alba', 'arben', 'gent'])
    expect(await prisma.notification.count({ where: { title: 'New announcement: Parents evening moved' } })).toBe(0)
  })

  it('does not notify anyone, or again, when staff widen the audience of a notified announcement', async () => {
    const announcement = await publish({ key: 'owner', audience: toGroup(groupAId) })

    await edit({ key: 'owner', id: announcement.id, audience: WHOLE_SCHOOL, overrides: { publish_mode: undefined } })

    expect(await countOf(announcement.id)).toBe(3)
  })

  it('does not notify when an announcement is archived', async () => {
    const announcement = await publish({ key: 'owner', audience: toGroup(groupAId) })
    const before = await prisma.notification.count()

    const response = await request(app).post(`${base()}/${announcement.id}/archive`).set('Authorization', await authed('owner'))

    expect(response.status, JSON.stringify(response.body)).toBe(200)
    expect(await prisma.notification.count()).toBe(before)
  })
})

describe('the sweep', () => {
  const NOW = new Date('2030-01-10T10:00:00.000Z')

  it('skips drafts, archived, already notified and not yet due announcements', async () => {
    const past = new Date(NOW.getTime() - ONE_HOUR_MS)
    const draft = await addAnnouncement({ publishAt: past, status: 'DRAFT' })
    const archived = await addAnnouncement({ publishAt: past, status: 'ARCHIVED' })
    const notified = await addAnnouncement({ publishAt: past, status: 'PUBLISHED', notifiedAt: past })
    const future = await addAnnouncement({ publishAt: new Date(NOW.getTime() + ONE_HOUR_MS) })

    expect(await sweepScheduledAnnouncements({ now: NOW })).toBe(0)

    for (const announcement of [draft, archived, notified, future]) {
      expect(await countOf(announcement.id)).toBe(0)
    }
    expect(await notifiedAtOf(draft.id)).toBeNull()
    expect(await notifiedAtOf(archived.id)).toBeNull()
    expect(await notifiedAtOf(future.id)).toBeNull()
    expect(await notifiedAtOf(notified.id)).toEqual(past)
  })

  it('notifies a due announcement exactly once however often it runs', async () => {
    const due = await addAnnouncement({ publishAt: new Date(NOW.getTime() - ONE_HOUR_MS) })

    expect(await sweepScheduledAnnouncements({ now: NOW })).toBe(1)
    expect(await sweepScheduledAnnouncements({ now: NOW })).toBe(0)

    expect(await notifiedKeys(due.id)).toEqual(['admin', ...EVERYONE_BUT_OWNER_AND_REMOVED.filter((key) => key !== 'admin')].sort())
    expect(await countOf(due.id)).toBe(EVERYONE_BUT_OWNER_AND_REMOVED.length)
  })

  it('drains a backlog one batch per call, oldest first', async () => {
    const ids: string[] = []
    for (let index = 0; index < 5; index += 1) {
      ids.push((await addAnnouncement({ publishAt: new Date(NOW.getTime() - (5 - index) * ONE_HOUR_MS), audience: toGroup(groupBId), title: `Notice ${index}` })).id)
    }

    expect(await sweepScheduledAnnouncements({ now: NOW, batchSize: 2 })).toBe(2)
    expect(await notifiedAtOf(ids[0])).not.toBeNull()
    expect(await notifiedAtOf(ids[1])).not.toBeNull()
    expect(await notifiedAtOf(ids[2])).toBeNull()
    expect(await sweepScheduledAnnouncements({ now: NOW, batchSize: 2 })).toBe(2)
    expect(await sweepScheduledAnnouncements({ now: NOW, batchSize: 2 })).toBe(1)
    expect(await sweepScheduledAnnouncements({ now: NOW, batchSize: 2 })).toBe(0)
    expect(await prisma.notification.count({ where: { type: 'ANNOUNCEMENT' } })).toBe(5 * 3)
  })

  it('claims each announcement once when sweeps run at the same time', async () => {
    const due = await Promise.all([1, 2, 3].map((index) => addAnnouncement({ publishAt: new Date(NOW.getTime() - index * ONE_HOUR_MS) })))

    const counts = await Promise.all([sweepScheduledAnnouncements({ now: NOW }), sweepScheduledAnnouncements({ now: NOW }), sweepScheduledAnnouncements({ now: NOW })])

    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(3)
    for (const announcement of due) {
      expect(await countOf(announcement.id)).toBe(EVERYONE_BUT_OWNER_AND_REMOVED.length)
    }
  })

  it('splits several due announcements between concurrent sweeps without duplicates', async () => {
    const due = await Promise.all([1, 2, 3, 4].map((index) => addAnnouncement({ publishAt: new Date(NOW.getTime() - index * ONE_HOUR_MS), audience: toGroup(groupBId) })))

    const counts = await Promise.all([sweepScheduledAnnouncements({ now: NOW, batchSize: 2 }), sweepScheduledAnnouncements({ now: NOW, batchSize: 2 })])
    const rest = await sweepScheduledAnnouncements({ now: NOW, batchSize: 2 })

    expect(counts.reduce((sum, count) => sum + count, 0) + rest).toBe(4)
    for (const announcement of due) {
      expect(await countOf(announcement.id)).toBe(3)
      expect(await notifiedAtOf(announcement.id)).not.toBeNull()
    }
  })

  it('keeps the announcements it notified when a later one fails, and a later run notifies the failed one', async () => {
    const original = await vi.importActual<typeof import('./create-notifications.ts')>('./create-notifications.ts')
    const first = await addAnnouncement({ publishAt: new Date(NOW.getTime() - 3 * ONE_HOUR_MS), audience: toGroup(groupBId) })
    const second = await addAnnouncement({ publishAt: new Date(NOW.getTime() - 2 * ONE_HOUR_MS), audience: toGroup(groupBId) })
    const third = await addAnnouncement({ publishAt: new Date(NOW.getTime() - ONE_HOUR_MS), audience: toGroup(groupBId) })
    vi.mocked(createNotifications).mockImplementationOnce(original.createNotifications).mockRejectedValueOnce(new Error('insert failed'))
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(await sweepScheduledAnnouncements({ now: NOW })).toBe(2)
    expect(logged).toHaveBeenCalledTimes(1)
    logged.mockRestore()

    expect(await countOf(first.id)).toBe(3)
    expect(await notifiedAtOf(second.id)).toBeNull()
    expect(await countOf(second.id)).toBe(0)
    expect(await countOf(third.id)).toBe(3)
    expect(await sweepScheduledAnnouncements({ now: NOW })).toBe(1)
    expect(await countOf(second.id)).toBe(3)
  })
})

describe('the unique index', () => {
  it('ignores a second notification for the same member, type and announcement', async () => {
    const announcement = await publish({ key: 'owner', audience: toGroup(groupBId) })
    const duplicate = { membershipId: membershipIds.besa, organizationId, type: 'ANNOUNCEMENT', title: 'Again', body: 'Again', link: '/dashboard/announcements', sourceId: announcement.id } as const

    await prisma.$transaction((tx) => createNotifications({ tx, notifications: [duplicate] }))

    expect(await countOf(announcement.id)).toBe(3)
    expect(await prisma.notification.count({ where: { membership_id: membershipIds.besa, title: 'Again' } })).toBe(0)
  })
})
