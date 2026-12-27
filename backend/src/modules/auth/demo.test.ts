import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createOrganization, createUser } from '../../../test/factories.ts'

let organizationId: string

beforeEach(async () => {
  const owner = await createUser({ email: 'owner@demo.shigjetademy.com', firstName: 'Besa', lastName: 'Kelmendi' })
  const student = await createUser({ email: 'student@demo.shigjetademy.com', firstName: 'Alba', lastName: 'Krasniqi' })
  await prisma.user.updateMany({ where: { id: { in: [owner.id, student.id] } }, data: { is_demo: true } })
  const organization = await createOrganization({ name: 'Prishtina Language Academy', ownerId: owner.id, members: [{ userId: student.id, role: 'STUDENT' }] })
  organizationId = organization.id
})

const openDemo = (role: string) => request(app).post('/api/auth/demo').send({ role })

describe('the live demo', () => {
  it('signs a visitor in as the role they picked, without a password', async () => {
    const response = await openDemo('owner')

    expect(response.status).toBe(200)
    expect(response.body.data.user).toMatchObject({ email: 'owner@demo.shigjetademy.com', is_demo: true })
    expect(response.body.data.accessToken).toEqual(expect.any(String))
  })

  it('lets the demo read everything and refuses every change, saying why', async () => {
    const { accessToken } = (await openDemo('owner')).body.data
    const auth = `Bearer ${accessToken}`

    expect((await request(app).get(`/api/organizations/${organizationId}/locations`).set('Authorization', auth)).status).toBe(200)

    const change = await request(app).post(`/api/organizations/${organizationId}/locations`).set('Authorization', auth).send({ name: 'New campus' })
    expect(change.status).toBe(403)
    expect(change.body).toMatchObject({ code: 'DEMO_READ_ONLY', error: expect.stringContaining('demo school') })

    const rename = await request(app).put('/api/auth/me').set('Authorization', auth).send({ first_name: 'X', last_name: 'Y', email: 'owner@demo.shigjetademy.com' })
    expect(rename.status).toBe(403)
    expect(await prisma.location.count({ where: { organization_id: organizationId, name: 'New campus' } })).toBe(0)
  })

  it('still lets the demo mark its own notifications read', async () => {
    const { accessToken } = (await openDemo('student')).body.data

    const response = await request(app).patch(`/api/organizations/${organizationId}/notifications/read-all`).set('Authorization', `Bearer ${accessToken}`)

    expect(response.status).not.toBe(403)
  })

  it('refuses a role the demo doesn’t offer, and says so when the demo school isn’t there', async () => {
    expect((await openDemo('platform-admin')).status).toBe(400)

    await prisma.user.updateMany({ where: { email: 'student@demo.shigjetademy.com' }, data: { is_demo: false } })
    expect((await openDemo('student')).status).toBe(404)
  })
})
