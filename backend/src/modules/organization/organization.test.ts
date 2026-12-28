import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createOrganization, createUser, loginAs } from '../../../test/factories.ts'
import { sentEmails } from '../../../test/fake-mailer.ts'

let adminAuth: string

beforeEach(async () => {
  await createUser({ email: 'admin@platform.test', isPlatformAdmin: true })
  adminAuth = await loginAs('admin@platform.test')
  const owner = await createUser({ email: 'owner@oxford.test' })
  const student = await createUser({ email: 'student@oxford.test' })
  await createOrganization({ name: 'Oxford Academy', type: 'ACADEMY', ownerId: owner.id, members: [{ userId: student.id, role: 'STUDENT' }] })
})

describe('platform admin endpoints', () => {
  it('refuses an organization owner', async () => {
    const ownerAuth = await loginAs('owner@oxford.test')

    expect((await request(app).get('/api/organizations').set('Authorization', ownerAuth)).status).toBe(403)
    expect((await request(app).get('/api/organizations/stats').set('Authorization', ownerAuth)).status).toBe(403)
  })

  it('lists clients with their owner and member counts', async () => {
    const response = await request(app).get('/api/organizations').set('Authorization', adminAuth)

    expect(response.status).toBe(200)
    expect(response.body.data).toEqual([
      expect.objectContaining({
        name: 'Oxford Academy',
        owner: expect.objectContaining({ email: 'owner@oxford.test' }),
        member_counts: { OWNER: 1, ADMIN: 0, LECTURER: 0, STUDENT: 1, GUARDIAN: 0 },
      }),
    ])
  })

  it('counts organizations, users and members by role', async () => {
    const stats = (await request(app).get('/api/organizations/stats').set('Authorization', adminAuth)).body.data

    expect(stats.organizations).toEqual({ total: 1, active: 1, suspended: 0 })
    expect(stats.new_organizations_this_month).toBe(1)
    expect(stats.users_total).toBe(3)
    expect(stats.members_by_role).toMatchObject({ OWNER: 1, STUDENT: 1 })
    expect(stats.organizations_per_week).toHaveLength(12)
    expect(stats.organizations_per_week.at(-1).count).toBe(1)
    expect(stats.organizations_by_type).toEqual([{ type: 'ACADEMY', count: 1 }])
    expect(stats.commission).toEqual({ total: [], this_month: [] })
  })

  it('lists what needs attention: people who never set up a school, unconfirmed sign-ups, and failed payments', async () => {
    await createUser({ email: 'stuck@school.test', firstName: 'Drita', lastName: 'Hoxha' })
    await prisma.user.create({ data: { email: 'waiting@school.test', first_name: 'W', last_name: 'P', password_hash: 'x', status: 'PENDING' } })
    await prisma.user.updateMany({ where: { email: 'stuck@school.test' }, data: { email_confirmed: true } })

    const { needs_attention: attention } = (await request(app).get('/api/organizations/stats').set('Authorization', adminAuth)).body.data

    expect(attention.unfinished_setup.people).toEqual([expect.objectContaining({ name: 'Drita Hoxha', email: 'stuck@school.test' })])
    expect(attention.unconfirmed_accounts).toBe(1)
    expect(attention.failed_payments).toEqual({ count: 0, items: [] })
    expect(attention.failed_refunds).toEqual({ count: 0, items: [] })
  })
})

describe('client detail and status', () => {
  const clientPath = async () => {
    const organization = await prisma.organization.findFirstOrThrow({ where: { name: 'Oxford Academy' } })
    return `/api/organizations/${organization.id}`
  }

  it('shows a client with its members and roles', async () => {
    const response = await request(app).get(await clientPath()).set('Authorization', adminAuth)

    expect(response.status).toBe(200)
    expect(response.body.data.members).toEqual([
      expect.objectContaining({ email: 'owner@oxford.test', role: 'OWNER' }),
      expect.objectContaining({ email: 'student@oxford.test', role: 'STUDENT' }),
    ])
  })

  it('refuses an owner and answers 404 for an unknown client', async () => {
    const ownerAuth = await loginAs('owner@oxford.test')

    expect((await request(app).get(await clientPath()).set('Authorization', ownerAuth)).status).toBe(403)
    expect((await request(app).get('/api/organizations/00000000-0000-4000-8000-000000000000').set('Authorization', adminAuth)).status).toBe(404)
  })

  it('suspends a client, which its owner sees, then reactivates it', async () => {
    const path = `${await clientPath()}/status`

    const suspended = await request(app).patch(path).set('Authorization', adminAuth).send({ status: 'SUSPENDED' })
    expect(suspended.body.data.status).toBe('SUSPENDED')

    const ownerAuth = await loginAs('owner@oxford.test')
    const me = await request(app).get('/api/auth/me').set('Authorization', ownerAuth)
    expect(me.body.data.memberships[0].organization.status).toBe('SUSPENDED')

    const restored = await request(app).patch(path).set('Authorization', adminAuth).send({ status: 'ACTIVE' })
    expect(restored.body.data.status).toBe('ACTIVE')
  })

  it('never suspends a public school, and keeps one open even if its row says suspended', async () => {
    const path = `${await clientPath()}/status`
    await prisma.organization.updateMany({ data: { sector: 'PUBLIC' } })

    const refused = await request(app).patch(path).set('Authorization', adminAuth).send({ status: 'SUSPENDED' })

    expect(refused.status).toBe(409)
    expect(refused.body.error).toContain('Public schools can’t be suspended')
    expect((await prisma.organization.findFirstOrThrow()).status).toBe('ACTIVE')
    expect(await prisma.activityLog.count({ where: { action: 'ORGANIZATION_SUSPENDED' } })).toBe(0)

    await prisma.organization.updateMany({ data: { status: 'SUSPENDED' } })
    const organization = await prisma.organization.findFirstOrThrow()
    const studentAuth = await loginAs('student@oxford.test')
    expect((await request(app).get(`/api/organizations/${organization.id}/announcements`).set('Authorization', studentAuth)).status).toBe(200)
  })

  it('only accepts active or suspended', async () => {
    const response = await request(app).patch(`${await clientPath()}/status`).set('Authorization', adminAuth).send({ status: 'DEACTIVATED' })

    expect(response.status).toBe(400)
  })
})

describe('a message from the platform admin to a school’s owner', () => {
  const messagePath = async () => {
    const organization = await prisma.organization.findFirstOrThrow({ where: { name: 'Oxford Academy' } })
    return `/api/organizations/${organization.id}/owner-message`
  }
  const MESSAGE = { subject: 'Your payment setup', message: 'Hi! Your online payments are almost ready.\nWe need one more document from you.' }

  it('emails the owner, puts it in their bell and logs it', async () => {
    const response = await request(app).post(await messagePath()).set('Authorization', adminAuth).send(MESSAGE)

    expect(response.status).toBe(201)
    expect(response.body.data.sent_to).toEqual({ name: 'Test User', email: 'owner@oxford.test' })
    const email = sentEmails().at(-1)
    expect(email).toMatchObject({ to: 'owner@oxford.test', subject: 'Your payment setup', replyTo: 'admin@platform.test' })
    expect(email?.text).toContain('We need one more document from you.')
    const notification = await prisma.notification.findFirstOrThrow({ where: { type: 'PLATFORM_MESSAGE' } })
    expect(notification).toMatchObject({ title: 'Message from Shigjetademy: Your payment setup', link: '/dashboard' })
    expect(notification.body).toBe('Hi! Your online payments are almost ready. We need one more document from you.')
    expect(await prisma.activityLog.findFirst({ where: { action: 'OWNER_MESSAGED' }, select: { subject_name: true } })).toEqual({ subject_name: 'Your payment setup' })

    const sent = (await request(app).get('/api/organizations/owner-messages').set('Authorization', adminAuth)).body.data
    expect(sent).toEqual([expect.objectContaining({ subject: 'Your payment setup', organization: expect.objectContaining({ name: 'Oxford Academy' }), owner: { name: 'Test User', email: 'owner@oxford.test' } })])
  })

  it('refuses an empty message, and anyone who isn’t a platform admin', async () => {
    const ownerAuth = await loginAs('owner@oxford.test')

    expect((await request(app).post(await messagePath()).set('Authorization', adminAuth).send({ subject: '', message: '' })).status).toBe(400)
    expect((await request(app).post(await messagePath()).set('Authorization', ownerAuth).send(MESSAGE)).status).toBe(403)
    expect((await request(app).get('/api/organizations/owner-messages').set('Authorization', ownerAuth)).status).toBe(403)
    expect(sentEmails()).toEqual([])
  })
})
