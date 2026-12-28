import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createUser, loginAs } from '../../../test/factories.ts'

const settingsPath = '/api/platform/settings'

let adminAuth: string
let userAuth: string

const DEFAULT_SETTINGS = { platform_name: 'Shigjetademy', logo_url: null, maintenance_mode: false, maintenance_message: null, announcement_message: null, announcement_ends_on: null }

const UPDATE = {
  platform_name: 'Shigjetademy Platform',
  logo_url: 'https://cdn.shigjetademy.test/logo.png',
  maintenance_mode: true,
  maintenance_message: 'Back soon',
  announcement_message: 'Maintenance on Sunday 22:00–23:00',
  announcement_ends_on: '2099-12-31',
}

beforeEach(async () => {
  await createUser({ email: 'admin@platform.test', isPlatformAdmin: true })
  await createUser({ email: 'owner@oxford.test' })
  adminAuth = await loginAs('admin@platform.test')
  userAuth = await loginAs('owner@oxford.test')
})

describe('platform settings', () => {
  it('gives the platform the defaults when no row exists yet', async () => {
    const response = await request(app).get(settingsPath).set('Authorization', adminAuth)

    expect(response.status).toBe(200)
    expect(response.body.data).toEqual(DEFAULT_SETTINGS)
    expect(await prisma.platformSettings.count()).toBe(0)
  })

  it('saves the new settings and logs the change', async () => {
    const response = await request(app).put(settingsPath).set('Authorization', adminAuth).send(UPDATE)

    expect(response.status).toBe(200)
    expect(response.body.data).toEqual(UPDATE)
    expect((await request(app).get(settingsPath).set('Authorization', adminAuth)).body.data).toEqual(UPDATE)
    const activity = await prisma.activityLog.findMany({ select: { action: true, actor_id: true, organization_id: true } })
    expect(activity).toEqual([{ action: 'PLATFORM_SETTINGS_UPDATED', actor_id: expect.any(String), organization_id: null }])
  })

  it('shows the announcement to everyone signed in until its last day, and nothing once it is cleared', async () => {
    const announcement = async () => (await request(app).get('/api/platform/announcement').set('Authorization', userAuth)).body.data
    const save = (changes: object) => request(app).put(settingsPath).set('Authorization', adminAuth).send({ ...UPDATE, maintenance_mode: false, ...changes })

    expect(await announcement()).toBeNull()

    await save({})
    expect(await announcement()).toEqual({ message: 'Maintenance on Sunday 22:00–23:00', ends_on: '2099-12-31' })

    await save({ announcement_ends_on: '2020-01-01' })
    expect(await announcement()).toBeNull()

    await save({ announcement_ends_on: '' })
    expect(await announcement()).toEqual({ message: 'Maintenance on Sunday 22:00–23:00', ends_on: null })

    await save({ announcement_message: '' })
    expect(await announcement()).toBeNull()
  })

  it('refuses a user who isn’t a platform admin', async () => {
    expect((await request(app).get(settingsPath).set('Authorization', userAuth)).status).toBe(403)
    expect((await request(app).put(settingsPath).set('Authorization', userAuth).send(UPDATE)).status).toBe(403)
  })
})
