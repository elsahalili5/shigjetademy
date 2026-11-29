import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { TEST_PASSWORD, createOrganization, createUser, loginAs } from '../../../test/factories.ts'
import * as createPlatformNotificationsModule from './create-platform-notifications.ts'

const BASE = '/api/platform/notifications'

const YLLKA = { name: 'Yllka Kindergarten', type: 'Kindergarten', country: 'XK', currency: 'EUR' } as const

let ownerAuth: string
let ownerIsAdminAuth: string
let adminAuth: string
let otherAdminAuth: string
let organizationId: string

const platformList = async (auth: string) => (await request(app).get(BASE).set('Authorization', auth)).body.data as { type: string; title: string; body: string; link: string }[]

const createClient = (auth = ownerAuth) => request(app).post('/api/organizations').set('Authorization', auth).send(YLLKA)

const setStatus = (status: 'ACTIVE' | 'SUSPENDED', auth = adminAuth) => request(app).patch(`/api/organizations/${organizationId}/status`).set('Authorization', auth).send({ status })

const ownerSettings = (action: 'deactivate' | 'reactivate') =>
  request(app)
    .post(`/api/organizations/${organizationId}/settings/${action}`)
    .set('Authorization', ownerAuth)
    .send({ confirm_name: 'Oxford Academy', password: TEST_PASSWORD })

const statusRows = () => prisma.notification.findMany({ where: { type: 'ORGANIZATION_STATUS_CHANGED' }, orderBy: { created_at: 'asc' } })

beforeEach(async () => {
  const owner = await createUser({ email: 'owner@oxford.test' })
  organizationId = (await createOrganization({ name: 'Oxford Academy', ownerId: owner.id })).id
  await createUser({ email: 'admin@platform.test', isPlatformAdmin: true })
  await createUser({ email: 'other@platform.test', isPlatformAdmin: true })
  const inactive = await createUser({ email: 'inactive@platform.test', isPlatformAdmin: true })
  await prisma.user.update({ where: { id: inactive.id }, data: { status: 'DISABLED' } })
  await createUser({ email: 'creator@platform.test', isPlatformAdmin: true })
  ownerAuth = await loginAs('owner@oxford.test')
  adminAuth = await loginAs('admin@platform.test')
  otherAdminAuth = await loginAs('other@platform.test')
  ownerIsAdminAuth = await loginAs('creator@platform.test')
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('a school registers', () => {
  it('notifies every active platform admin once, with the school and its page', async () => {
    const response = await createClient()

    expect(response.status).toBe(201)
    for (const auth of [adminAuth, otherAdminAuth, ownerIsAdminAuth]) {
      expect(await platformList(auth)).toEqual([
        expect.objectContaining({ type: 'ORGANIZATION_REGISTERED', title: 'New school registered: Yllka Kindergarten', body: 'Kindergarten, XK.', link: `/dashboard/clients/${response.body.data.id}` }),
      ])
    }
    expect(await prisma.notification.count({ where: { type: 'ORGANIZATION_REGISTERED' } })).toBe(3)
  })

  it('notifies neither the disabled admin, the school members nor the school bells', async () => {
    await createClient()

    expect(await prisma.notification.count({ where: { type: 'ORGANIZATION_REGISTERED', user: { email: { not: { in: ['admin@platform.test', 'other@platform.test', 'creator@platform.test'] } } } } })).toBe(0)
    expect(await prisma.notification.count({ where: { organization_id: { not: null } } })).toBe(0)
    expect((await request(app).get(`/api/organizations/${organizationId}/notifications`).set('Authorization', ownerAuth)).body.data).toEqual([])
  })

  it('skips the creator when they are a platform admin themselves', async () => {
    await createClient(ownerIsAdminAuth)

    expect(await platformList(ownerIsAdminAuth)).toEqual([])
    expect(await platformList(adminAuth)).toHaveLength(1)
    expect(await platformList(otherAdminAuth)).toHaveLength(1)
  })

  it('does not create the school when notifying fails', async () => {
    vi.spyOn(createPlatformNotificationsModule, 'createPlatformNotifications').mockRejectedValueOnce(new Error('boom'))

    const response = await createClient()

    expect(response.status).toBe(500)
    expect(await prisma.organization.count({ where: { name: YLLKA.name } })).toBe(0)
    expect(await prisma.membership.count({ where: { organization: { name: YLLKA.name } } })).toBe(0)
  })

  it('leaves no notification when creating the school fails', async () => {
    const response = await request(app).post('/api/organizations').set('Authorization', ownerAuth).send({ ...YLLKA, name: '' })

    expect(response.status).toBe(400)
    expect(await prisma.notification.count()).toBe(0)
  })
})

describe('a school changes status', () => {
  it('notifies the other active platform admins when the platform suspends it, not the actor', async () => {
    expect((await setStatus('SUSPENDED')).status).toBe(200)

    expect(await platformList(adminAuth)).toEqual([])
    expect(await platformList(otherAdminAuth)).toEqual([
      expect.objectContaining({ type: 'ORGANIZATION_STATUS_CHANGED', title: 'School suspended: Oxford Academy', body: 'Oxford Academy was suspended.', link: `/dashboard/clients/${organizationId}` }),
    ])
    expect(await platformList(ownerIsAdminAuth)).toHaveLength(1)
    expect(await statusRows()).toHaveLength(2)
  })

  it('notifies each change on its own: suspend, reactivate, suspend again', async () => {
    await setStatus('SUSPENDED')
    await setStatus('ACTIVE')
    await setStatus('SUSPENDED')

    expect((await platformList(otherAdminAuth)).map((item) => item.title)).toEqual(['School suspended: Oxford Academy', 'School reactivated: Oxford Academy', 'School suspended: Oxford Academy'])
    const rows = await statusRows()
    expect(rows).toHaveLength(6)
    expect(new Set(rows.map((row) => row.source_id)).size).toBe(3)
  })

  it('uses the activity log row of the change as its source id', async () => {
    await setStatus('SUSPENDED')

    const log = await prisma.activityLog.findFirstOrThrow({ where: { organization_id: organizationId, action: 'ORGANIZATION_SUSPENDED' } })
    expect((await statusRows()).every((row) => row.source_id === log.id)).toBe(true)
  })

  it('notifies nobody for an update to the status it already has', async () => {
    expect((await setStatus('ACTIVE')).status).toBe(200)

    expect(await statusRows()).toEqual([])
  })

  it('notifies when the owner deactivates and when they reactivate, never the owner who is an admin themselves', async () => {
    expect((await ownerSettings('deactivate')).status).toBe(200)
    expect((await ownerSettings('reactivate')).status).toBe(200)

    expect((await platformList(adminAuth)).map((item) => item.title)).toEqual(['School reactivated: Oxford Academy', 'School deactivated: Oxford Academy'])
    expect(await prisma.notification.count({ where: { type: 'ORGANIZATION_STATUS_CHANGED' } })).toBe(6)
  })

  it('excludes an owner who is a platform admin from their own deactivation', async () => {
    const owner = await prisma.user.findUniqueOrThrow({ where: { email: 'owner@oxford.test' } })
    const role = await prisma.role.findFirstOrThrow({ where: { name: 'PLATFORM_ADMIN' } })
    await prisma.userRole.create({ data: { user_id: owner.id, role_id: role.id } })

    await ownerSettings('deactivate')

    expect(await platformList(ownerAuth)).toEqual([])
    expect(await platformList(adminAuth)).toHaveLength(1)
  })

  it('does not change the status or log it when notifying fails', async () => {
    vi.spyOn(createPlatformNotificationsModule, 'createPlatformNotifications').mockRejectedValueOnce(new Error('boom'))

    const response = await setStatus('SUSPENDED')

    expect(response.status).toBe(500)
    expect((await prisma.organization.findUniqueOrThrow({ where: { id: organizationId } })).status).toBe('ACTIVE')
    expect(await prisma.activityLog.count({ where: { organization_id: organizationId, action: 'ORGANIZATION_SUSPENDED' } })).toBe(0)
    expect(await statusRows()).toEqual([])
  })
})
