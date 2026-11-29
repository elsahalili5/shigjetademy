import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import type { NotificationType } from '@generated/prisma/enums.ts'
import { createOrganization, createUser, loginAs } from '../../../test/factories.ts'
import { createPlatformNotifications } from './create-platform-notifications.ts'
import { NotificationService } from './notifications.service.ts'

type MemberKey = 'owner' | 'admin' | 'lecturer' | 'student' | 'guardian'

const ROLE_OF = { owner: 'OWNER', admin: 'ADMIN', lecturer: 'LECTURER', student: 'STUDENT', guardian: 'GUARDIAN' } as const

const MEMBER_KEYS = Object.keys(ROLE_OF) as MemberKey[]

const LIST_LIMIT = 30

const ONE_DAY_MS = 86_400_000

const RETENTION_DAYS = 90

const NOW = new Date('2026-11-29T12:00:00.000Z')

const BASE = '/api/platform/notifications'

const ROUTES = [
  { method: 'get', path: '' },
  { method: 'get', path: '/unread-count' },
  { method: 'patch', path: '/read-all' },
  { method: 'patch', path: '/00000000-0000-4000-8000-000000000000/read' },
] as const

let adminId: string
let otherAdminId: string
let membershipId: string
let organizationId: string
let adminAuth: string
let otherAdminAuth: string

type AddPlatformParams = {
  userId?: string
  type?: NotificationType
  sourceId?: string
  title?: string
  createdAt?: Date
  readAt?: Date | null
}

const addPlatform = ({ userId = adminId, type = 'ORGANIZATION_REGISTERED', sourceId = crypto.randomUUID(), title = 'New school', createdAt, readAt = null }: AddPlatformParams = {}) =>
  prisma.notification.create({ data: { user_id: userId, type, title, body: 'Oxford Academy registered.', link: '/organizations', source_id: sourceId, created_at: createdAt, read_at: readAt } })

const addSchool = ({ type = 'ANNOUNCEMENT', createdAt }: { type?: NotificationType; createdAt?: Date } = {}) =>
  prisma.notification.create({
    data: { organization_id: organizationId, membership_id: membershipId, type, title: 'Parents evening', body: 'Join us.', link: '/announcements', source_id: crypto.randomUUID(), created_at: createdAt },
  })

const daysBefore = (days: number) => new Date(NOW.getTime() - days * ONE_DAY_MS)

const get = (path = '', auth = adminAuth) => request(app).get(`${BASE}${path}`).set('Authorization', auth)

const patch = (path: string, auth = adminAuth) => request(app).patch(`${BASE}${path}`).set('Authorization', auth)

beforeEach(async () => {
  adminId = (await createUser({ email: 'admin@platform.test', isPlatformAdmin: true })).id
  otherAdminId = (await createUser({ email: 'other@platform.test', isPlatformAdmin: true })).id
  adminAuth = await loginAs('admin@platform.test')
  otherAdminAuth = await loginAs('other@platform.test')
})

describe('platform notifications', () => {
  it('lists only the caller’s platform notifications, newest first, in the bell shape', async () => {
    const older = await addPlatform({ title: 'Older', createdAt: daysBefore(2) })
    const newer = await addPlatform({ type: 'ORGANIZATION_TRIAL_ENDING', title: 'Newer', createdAt: daysBefore(1) })
    await addPlatform({ userId: otherAdminId, title: 'Not yours' })

    const response = await get()

    expect(response.status).toBe(200)
    expect(response.body.data).toEqual([
      { id: newer.id, type: 'ORGANIZATION_TRIAL_ENDING', title: 'Newer', body: 'Oxford Academy registered.', link: '/organizations', read_at: null, created_at: daysBefore(1).toISOString() },
      { id: older.id, type: 'ORGANIZATION_REGISTERED', title: 'Older', body: 'Oxford Academy registered.', link: '/organizations', read_at: null, created_at: daysBefore(2).toISOString() },
    ])
  })

  it('lists at most 30', async () => {
    await prisma.notification.createMany({
      data: Array.from({ length: LIST_LIMIT + 5 }, (_, index) => ({
        user_id: adminId,
        type: 'ORGANIZATION_REGISTERED' as const,
        title: `n${index}`,
        body: 'b',
        link: '/organizations',
        source_id: crypto.randomUUID(),
        created_at: new Date(NOW.getTime() - index * 1000),
      })),
    })

    const response = await get()

    expect(response.body.data).toHaveLength(LIST_LIMIT)
    expect(response.body.data[0].title).toBe('n0')
  })

  it('counts unread and follows reads', async () => {
    const first = await addPlatform()
    await addPlatform()
    await addPlatform({ readAt: NOW })
    await addPlatform({ userId: otherAdminId })

    expect((await get('/unread-count')).body.data).toEqual({ count: 2 })
    expect((await patch(`/${first.id}/read`)).status).toBe(200)
    expect((await get('/unread-count')).body.data).toEqual({ count: 1 })
  })

  it('marks one read without overwriting an earlier read time', async () => {
    const notification = await addPlatform()

    const first = await patch(`/${notification.id}/read`)
    const second = await patch(`/${notification.id}/read`)

    expect(first.status).toBe(200)
    expect(first.body.data.read_at).toEqual(expect.any(String))
    expect(second.body.data.read_at).toBe(first.body.data.read_at)
  })

  it('answers 404 for another admin’s notification and for a school notification', async () => {
    const theirs = await addPlatform({ userId: otherAdminId })
    const owner = await createUser({ email: 'owner@oxford.test' })
    const organization = await createOrganization({ name: 'Oxford Academy', ownerId: owner.id })
    organizationId = organization.id
    membershipId = (await prisma.membership.findFirstOrThrow({ where: { organization_id: organizationId, user_id: owner.id } })).id
    const school = await addSchool()

    expect((await patch(`/${theirs.id}/read`)).status).toBe(404)
    expect((await patch(`/${school.id}/read`)).status).toBe(404)
    expect((await prisma.notification.findUniqueOrThrow({ where: { id: theirs.id } })).read_at).toBeNull()
    expect((await prisma.notification.findUniqueOrThrow({ where: { id: school.id } })).read_at).toBeNull()
  })

  it('marks all read for the caller only', async () => {
    await addPlatform()
    await addPlatform()
    await addPlatform({ userId: otherAdminId })

    const response = await patch('/read-all')

    expect(response.status).toBe(204)
    expect((await get('/unread-count')).body.data.count).toBe(0)
    expect((await get('/unread-count', otherAdminAuth)).body.data.count).toBe(1)
  })
})

describe('who may call the platform notification routes', () => {
  it('refuses every school role and anonymous callers on every route', async () => {
    const users = {} as Record<MemberKey, { id: string }>
    for (const key of MEMBER_KEYS) users[key] = await createUser({ email: `${key}@oxford.test` })
    await createOrganization({
      name: 'Oxford Academy',
      ownerId: users.owner.id,
      members: MEMBER_KEYS.filter((key) => key !== 'owner').map((key) => ({ userId: users[key].id, role: ROLE_OF[key] })),
    })

    for (const route of ROUTES) {
      expect((await request(app)[route.method](`${BASE}${route.path}`)).status).toBe(401)
      for (const key of MEMBER_KEYS) {
        const response = await request(app)[route.method](`${BASE}${route.path}`).set('Authorization', await loginAs(`${key}@oxford.test`))
        expect(response.status, `${key} ${route.method} ${route.path}`).toBe(403)
      }
    }
  })
})

describe('a user who is both a platform admin and a school member', () => {
  beforeEach(async () => {
    const organization = await createOrganization({ name: 'Oxford Academy', ownerId: adminId })
    organizationId = organization.id
    membershipId = (await prisma.membership.findFirstOrThrow({ where: { organization_id: organizationId, user_id: adminId } })).id
  })

  it('never sees platform rows in the school bell, nor school rows in the platform bell', async () => {
    const platform = await addPlatform()
    const school = await addSchool()
    const schoolPath = `/api/organizations/${organizationId}/notifications`

    const schoolList = await request(app).get(schoolPath).set('Authorization', adminAuth)
    const schoolCount = await request(app).get(`${schoolPath}/unread-count`).set('Authorization', adminAuth)
    const platformList = await get()

    expect(schoolList.body.data.map((item: { id: string }) => item.id)).toEqual([school.id])
    expect(schoolCount.body.data.count).toBe(1)
    expect(platformList.body.data.map((item: { id: string }) => item.id)).toEqual([platform.id])
  })

  it('cannot mark a platform row read through the school route, nor read-all across the scopes', async () => {
    const platform = await addPlatform()
    const school = await addSchool()
    const schoolPath = `/api/organizations/${organizationId}/notifications`

    expect((await request(app).patch(`${schoolPath}/${platform.id}/read`).set('Authorization', adminAuth)).status).toBe(404)
    expect((await request(app).patch(`${schoolPath}/read-all`).set('Authorization', adminAuth)).status).toBe(204)

    expect((await prisma.notification.findUniqueOrThrow({ where: { id: school.id } })).read_at).not.toBeNull()
    expect((await prisma.notification.findUniqueOrThrow({ where: { id: platform.id } })).read_at).toBeNull()
  })
})

describe('the notification scope constraints', () => {
  beforeEach(async () => {
    const organization = await createOrganization({ name: 'Oxford Academy', ownerId: adminId })
    organizationId = organization.id
    membershipId = (await prisma.membership.findFirstOrThrow({ where: { organization_id: organizationId, user_id: adminId } })).id
  })

  const row = { title: 't', body: 'b', link: '/x' }

  it('accepts a school row and a platform row', async () => {
    await expect(addSchool()).resolves.toBeTruthy()
    await expect(addPlatform()).resolves.toBeTruthy()
  })

  it('rejects a row with both scopes', async () => {
    await expect(
      prisma.notification.create({ data: { ...row, type: 'ANNOUNCEMENT', source_id: crypto.randomUUID(), organization_id: organizationId, membership_id: membershipId, user_id: adminId } }),
    ).rejects.toThrow()
  })

  it('rejects a row with neither scope', async () => {
    await expect(prisma.notification.create({ data: { ...row, type: 'ANNOUNCEMENT', source_id: crypto.randomUUID() } })).rejects.toThrow()
  })

  it('rejects a partial scope', async () => {
    await expect(prisma.notification.create({ data: { ...row, type: 'ANNOUNCEMENT', source_id: crypto.randomUUID(), membership_id: membershipId } })).rejects.toThrow()
    await expect(prisma.notification.create({ data: { ...row, type: 'ORGANIZATION_REGISTERED', source_id: crypto.randomUUID(), user_id: adminId, organization_id: organizationId } })).rejects.toThrow()
  })

  it('rejects a platform type with a school scope', async () => {
    await expect(addSchool({ type: 'ORGANIZATION_REGISTERED' })).rejects.toThrow()
  })

  it('rejects a school type with a platform scope', async () => {
    await expect(addPlatform({ type: 'ANNOUNCEMENT' })).rejects.toThrow()
  })

  it('rejects a duplicate user, type and source, but allows another type or user', async () => {
    const sourceId = crypto.randomUUID()
    await addPlatform({ sourceId })

    await expect(addPlatform({ sourceId })).rejects.toThrow()
    await expect(addPlatform({ sourceId, type: 'ORGANIZATION_TRIAL_ENDING' })).resolves.toBeTruthy()
    await expect(addPlatform({ sourceId, userId: otherAdminId })).resolves.toBeTruthy()
  })

  it('deletes platform rows with their user', async () => {
    await addPlatform()

    await prisma.user.delete({ where: { id: adminId } })

    expect(await prisma.notification.count({ where: { user_id: adminId } })).toBe(0)
  })
})

describe('createPlatformNotifications', () => {
  const notification = (overrides: { userId?: string; sourceId: string }) => ({
    userId: adminId,
    type: 'ORGANIZATION_REGISTERED' as const,
    title: 'New school',
    body: 'Oxford Academy registered.',
    link: '/organizations',
    ...overrides,
  })

  it('inserts every notification and ignores repeats', async () => {
    const sourceId = crypto.randomUUID()
    const items = [notification({ sourceId }), notification({ sourceId, userId: otherAdminId })]

    await prisma.$transaction((tx) => createPlatformNotifications({ tx, notifications: items }))
    await prisma.$transaction((tx) => createPlatformNotifications({ tx, notifications: items }))

    expect(await prisma.notification.count({ where: { source_id: sourceId } })).toBe(2)
  })

  it('keeps one row when identical calls run at once', async () => {
    const items = [notification({ sourceId: crypto.randomUUID() })]

    await Promise.all(Array.from({ length: 5 }, () => prisma.$transaction((tx) => createPlatformNotifications({ tx, notifications: items }))))

    expect(await prisma.notification.count({ where: { user_id: adminId } })).toBe(1)
  })
})

describe('retention', () => {
  it('deletes platform rows older than 90 days and keeps newer ones', async () => {
    const old = await addPlatform({ createdAt: daysBefore(RETENTION_DAYS + 1) })
    const boundary = await addPlatform({ createdAt: daysBefore(RETENTION_DAYS) })
    const recent = await addPlatform({ createdAt: daysBefore(1) })

    expect(await NotificationService.deleteOld({ now: NOW })).toBe(1)

    const remaining = (await prisma.notification.findMany({ select: { id: true } })).map((item) => item.id).sort()
    expect(remaining).toEqual([boundary.id, recent.id].sort())
    expect(remaining).not.toContain(old.id)
  })
})
