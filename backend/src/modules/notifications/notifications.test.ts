import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import type { NotificationItem } from '@shigjetademy/shared/notifications'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import type { NotificationType } from '@generated/prisma/enums.ts'
import { createOrganization, createUser, loginAs } from '../../../test/factories.ts'
import { NotificationService } from './notifications.service.ts'

type MemberKey = 'owner' | 'admin' | 'lecturer' | 'student' | 'guardian'

const ROLE_OF = { owner: 'OWNER', admin: 'ADMIN', lecturer: 'LECTURER', student: 'STUDENT', guardian: 'GUARDIAN' } as const

const MEMBER_KEYS = Object.keys(ROLE_OF) as MemberKey[]

const LIST_LIMIT = 30

const ONE_DAY_MS = 86_400_000

const RETENTION_DAYS = 90

const NOW = new Date('2026-11-28T12:00:00.000Z')

const emailOf = (key: MemberKey) => `${key}@oxford.test`

let organizationId: string
let yllkaOrganizationId: string
const membershipIds = {} as Record<MemberKey, string>
let studentYllkaMembershipId: string

const base = (orgId = organizationId) => `/api/organizations/${orgId}/notifications`

const authed = (key: MemberKey) => loginAs(emailOf(key))

const get = async (key: MemberKey, path = '', orgId = organizationId) => request(app).get(`${base(orgId)}${path}`).set('Authorization', await authed(key))

const patch = async (key: MemberKey, path: string, orgId = organizationId) => request(app).patch(`${base(orgId)}${path}`).set('Authorization', await authed(key))

type AddNotificationParams = {
  membershipId: string
  orgId?: string
  type?: NotificationType
  sourceId?: string
  title?: string
  createdAt?: Date
  readAt?: Date | null
}

const addNotification = ({ membershipId, orgId = organizationId, type = 'ANNOUNCEMENT', sourceId = crypto.randomUUID(), title = 'Parents evening', createdAt, readAt = null }: AddNotificationParams) =>
  prisma.notification.create({
    data: { organization_id: orgId, membership_id: membershipId, type, title, body: 'Join us on Friday.', link: '/announcements', source_id: sourceId, created_at: createdAt, read_at: readAt },
  })

const unreadOf = async (key: MemberKey) => {
  const response = await get(key, '/unread-count')
  expect(response.status).toBe(200)
  return response.body.data.count as number
}

beforeEach(async () => {
  const users = {} as Record<MemberKey, { id: string }>
  for (const key of MEMBER_KEYS) users[key] = await createUser({ email: emailOf(key) })
  const yllkaOwner = await createUser({ email: 'owner@yllka.test' })
  const organization = await createOrganization({
    name: 'Oxford Academy',
    ownerId: users.owner.id,
    members: MEMBER_KEYS.filter((key) => key !== 'owner').map((key) => ({ userId: users[key].id, role: ROLE_OF[key] })),
  })
  organizationId = organization.id
  const yllka = await createOrganization({ name: 'Yllka Kindergarten', ownerId: yllkaOwner.id, members: [{ userId: users.student.id, role: 'STUDENT' }] })
  yllkaOrganizationId = yllka.id
  for (const membership of await prisma.membership.findMany({ where: { organization_id: organizationId } })) {
    const key = MEMBER_KEYS.find((candidate) => users[candidate].id === membership.user_id)
    if (key) membershipIds[key] = membership.id
  }
  studentYllkaMembershipId = (await prisma.membership.findFirstOrThrow({ where: { organization_id: yllkaOrganizationId, user_id: users.student.id } })).id
})

describe('listing notifications', () => {
  it('lists only the caller’s own notifications, in the shape the bell shows', async () => {
    const mine = await addNotification({ membershipId: membershipIds.student, type: 'TEST_RESULT', title: 'Your result', sourceId: '11111111-1111-4111-8111-111111111111' })
    await addNotification({ membershipId: membershipIds.guardian, title: 'Not yours' })

    const response = await get('student')

    expect(response.status).toBe(200)
    expect(response.body.data).toEqual([
      {
        id: mine.id,
        type: 'TEST_RESULT',
        title: 'Your result',
        body: 'Join us on Friday.',
        link: '/announcements',
        read_at: null,
        created_at: mine.created_at.toISOString(),
      },
    ])
  })

  it('lists only the active organization’s notifications when the user belongs to two', async () => {
    await addNotification({ membershipId: membershipIds.student, title: 'Oxford news' })
    await addNotification({ membershipId: studentYllkaMembershipId, orgId: yllkaOrganizationId, title: 'Yllka news' })

    const oxford = (await get('student')).body.data as NotificationItem[]
    const yllka = (await get('student', '', yllkaOrganizationId)).body.data as NotificationItem[]

    expect(oxford.map((item) => item.title)).toEqual(['Oxford news'])
    expect(yllka.map((item) => item.title)).toEqual(['Yllka news'])
    expect(await unreadOf('student')).toBe(1)
  })

  it('lists the newest first and no more than 30', async () => {
    const TOTAL = LIST_LIMIT + 5
    for (let index = 0; index < TOTAL; index++) {
      await addNotification({ membershipId: membershipIds.student, title: `Notice ${index}`, createdAt: new Date(NOW.getTime() + index * 1000) })
    }

    const titles = ((await get('student')).body.data as NotificationItem[]).map((item) => item.title)

    expect(titles).toHaveLength(LIST_LIMIT)
    expect(titles[0]).toBe(`Notice ${TOTAL - 1}`)
    expect(titles[LIST_LIMIT - 1]).toBe(`Notice ${TOTAL - LIST_LIMIT}`)
  })

  it('refuses a member who is no longer active in the organization', async () => {
    await addNotification({ membershipId: membershipIds.student })
    await prisma.membership.update({ where: { id: membershipIds.student }, data: { status: 'REMOVED' } })

    const response = await get('student')

    expect(response.status).toBe(403)
  })

  it('refuses a request without a login', async () => {
    const response = await request(app).get(base())

    expect(response.status).toBe(401)
  })

  it.each(MEMBER_KEYS)('lets the %s list, count and read their own notifications', async (key) => {
    const own = await addNotification({ membershipId: membershipIds[key] })
    await addNotification({ membershipId: membershipIds[key], sourceId: crypto.randomUUID() })

    const list = await get(key)
    const count = await get(key, '/unread-count')
    const marked = await patch(key, `/${own.id}/read`)
    const markedAll = await patch(key, '/read-all')

    expect(list.status).toBe(200)
    expect(list.body.data).toHaveLength(2)
    expect(count.body.data).toEqual({ count: 2 })
    expect(marked.status).toBe(200)
    expect(marked.body.data.read_at).not.toBeNull()
    expect(markedAll.status).toBe(204)
    expect(await unreadOf(key)).toBe(0)
  })
})

describe('counting unread notifications', () => {
  it('counts the unread ones, beyond the 30 the list shows, and follows reads', async () => {
    const TOTAL = LIST_LIMIT + 2
    for (let index = 0; index < TOTAL; index++) await addNotification({ membershipId: membershipIds.student })
    await addNotification({ membershipId: membershipIds.student, readAt: NOW })
    const first = ((await get('student')).body.data as NotificationItem[]).find((item) => item.read_at === null)
    if (!first) throw new Error('Expected an unread notification in the list')

    expect(await unreadOf('student')).toBe(TOTAL)

    await patch('student', `/${first.id}/read`)

    expect(await unreadOf('student')).toBe(TOTAL - 1)
  })

  it('does not count another member’s notifications', async () => {
    await addNotification({ membershipId: membershipIds.guardian })

    expect(await unreadOf('student')).toBe(0)
  })
})

describe('marking one notification read', () => {
  it('sets read_at and leaves the other notifications unread', async () => {
    const target = await addNotification({ membershipId: membershipIds.student })
    const other = await addNotification({ membershipId: membershipIds.student })

    const response = await patch('student', `/${target.id}/read`)

    expect(response.status).toBe(200)
    expect(response.body.data.id).toBe(target.id)
    expect(response.body.data.read_at).not.toBeNull()
    expect((await prisma.notification.findUniqueOrThrow({ where: { id: other.id } })).read_at).toBeNull()
  })

  it('keeps the first read_at when it is marked read again', async () => {
    const firstRead = new Date('2026-11-01T08:00:00.000Z')
    const target = await addNotification({ membershipId: membershipIds.student, readAt: firstRead })

    const response = await patch('student', `/${target.id}/read`)

    expect(response.status).toBe(200)
    expect(response.body.data.read_at).toBe(firstRead.toISOString())
    expect((await prisma.notification.findUniqueOrThrow({ where: { id: target.id } })).read_at).toEqual(firstRead)
  })

  it('answers 404 for another member’s notification and leaves it unread', async () => {
    const foreign = await addNotification({ membershipId: membershipIds.guardian })

    const response = await patch('student', `/${foreign.id}/read`)

    expect(response.status).toBe(404)
    expect((await prisma.notification.findUniqueOrThrow({ where: { id: foreign.id } })).read_at).toBeNull()
  })

  it('answers 404 for the caller’s own notification of another organization', async () => {
    const inYllka = await addNotification({ membershipId: studentYllkaMembershipId, orgId: yllkaOrganizationId })

    const response = await patch('student', `/${inYllka.id}/read`)

    expect(response.status).toBe(404)
    expect((await prisma.notification.findUniqueOrThrow({ where: { id: inYllka.id } })).read_at).toBeNull()
  })

  it('answers 404 for an id that does not exist and 400 for one that is not an id', async () => {
    const missing = await patch('student', `/${crypto.randomUUID()}/read`)
    const malformed = await patch('student', '/not-an-id/read')

    expect(missing.status).toBe(404)
    expect(malformed.status).toBe(400)
  })
})

describe('marking all notifications read', () => {
  it('reads only the caller’s unread notifications of the active organization', async () => {
    const alreadyRead = new Date('2026-11-01T08:00:00.000Z')
    const mineRead = await addNotification({ membershipId: membershipIds.student, readAt: alreadyRead })
    const mineUnread = await addNotification({ membershipId: membershipIds.student })
    const guardians = await addNotification({ membershipId: membershipIds.guardian })
    const inYllka = await addNotification({ membershipId: studentYllkaMembershipId, orgId: yllkaOrganizationId })

    const response = await patch('student', '/read-all')

    expect(response.status).toBe(204)
    const readAtOf = async (id: string) => (await prisma.notification.findUniqueOrThrow({ where: { id } })).read_at
    expect(await readAtOf(mineUnread.id)).not.toBeNull()
    expect(await readAtOf(mineRead.id)).toEqual(alreadyRead)
    expect(await readAtOf(guardians.id)).toBeNull()
    expect(await readAtOf(inYllka.id)).toBeNull()
  })

  it('refuses a member who is no longer active', async () => {
    await prisma.membership.update({ where: { id: membershipIds.student }, data: { status: 'REMOVED' } })

    const response = await patch('student', '/read-all')

    expect(response.status).toBe(403)
  })
})

describe('duplicate prevention', () => {
  const SOURCE_ID = '22222222-2222-4222-8222-222222222222'

  it('rejects a second notification of the same member, type and source', async () => {
    await addNotification({ membershipId: membershipIds.student, type: 'ASSIGNMENT', sourceId: SOURCE_ID })

    await expect(addNotification({ membershipId: membershipIds.student, type: 'ASSIGNMENT', sourceId: SOURCE_ID })).rejects.toMatchObject({ code: 'P2002' })
  })

  it('rejects the duplicate even after the first was read, and allows the same source for another member or type', async () => {
    await addNotification({ membershipId: membershipIds.student, type: 'ASSIGNMENT', sourceId: SOURCE_ID, readAt: NOW })

    await expect(addNotification({ membershipId: membershipIds.student, type: 'ASSIGNMENT', sourceId: SOURCE_ID })).rejects.toMatchObject({ code: 'P2002' })
    await expect(addNotification({ membershipId: membershipIds.guardian, type: 'ASSIGNMENT', sourceId: SOURCE_ID })).resolves.toBeDefined()
    await expect(addNotification({ membershipId: membershipIds.student, type: 'ASSIGNMENT_MARKED', sourceId: SOURCE_ID })).resolves.toBeDefined()
  })

  it('rejects a second unread inbox notification of a conversation', async () => {
    await addNotification({ membershipId: membershipIds.student, type: 'INBOX_MESSAGE', sourceId: SOURCE_ID })

    await expect(addNotification({ membershipId: membershipIds.student, type: 'INBOX_MESSAGE', sourceId: SOURCE_ID })).rejects.toMatchObject({ code: 'P2002' })
  })

  it('allows a new inbox notification once the previous one was read', async () => {
    await addNotification({ membershipId: membershipIds.student, type: 'INBOX_MESSAGE', sourceId: SOURCE_ID, readAt: NOW })

    await expect(addNotification({ membershipId: membershipIds.student, type: 'INBOX_MESSAGE', sourceId: SOURCE_ID })).resolves.toBeDefined()
    expect(await prisma.notification.count({ where: { type: 'INBOX_MESSAGE', source_id: SOURCE_ID } })).toBe(2)
  })
})

describe('deleting old notifications', () => {
  const daysBefore = (days: number, extraMs = 0) => new Date(NOW.getTime() - days * ONE_DAY_MS - extraMs)

  it('deletes notifications older than 90 days for every member and keeps the rest', async () => {
    const old = await addNotification({ membershipId: membershipIds.student, createdAt: daysBefore(RETENTION_DAYS, 1) })
    const oldRead = await addNotification({ membershipId: membershipIds.guardian, createdAt: daysBefore(RETENTION_DAYS + 30), readAt: NOW })
    const oldInYllka = await addNotification({ membershipId: studentYllkaMembershipId, orgId: yllkaOrganizationId, createdAt: daysBefore(200) })
    const recent = await addNotification({ membershipId: membershipIds.student, createdAt: daysBefore(RETENTION_DAYS - 1) })
    const today = await addNotification({ membershipId: membershipIds.owner, createdAt: NOW })

    const deleted = await NotificationService.deleteOld({ now: NOW })

    expect(deleted).toBe(3)
    const remaining = (await prisma.notification.findMany({ select: { id: true } })).map((row) => row.id).sort()
    expect(remaining).toEqual([recent.id, today.id].sort())
    expect(remaining).not.toContain(old.id)
    expect(remaining).not.toContain(oldRead.id)
    expect(remaining).not.toContain(oldInYllka.id)
  })

  it('keeps a notification of exactly 90 days and deletes it a moment later', async () => {
    const boundary = await addNotification({ membershipId: membershipIds.student, createdAt: daysBefore(RETENTION_DAYS) })

    expect(await NotificationService.deleteOld({ now: NOW })).toBe(0)
    expect(await NotificationService.deleteOld({ now: new Date(NOW.getTime() + 1) })).toBe(1)
    expect(await prisma.notification.count({ where: { id: boundary.id } })).toBe(0)
  })

  it('returns 0 when nothing is old enough', async () => {
    await addNotification({ membershipId: membershipIds.student, createdAt: NOW })

    expect(await NotificationService.deleteOld({ now: NOW })).toBe(0)
  })
})
