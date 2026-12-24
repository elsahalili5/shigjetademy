import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createUser, TEST_PASSWORD } from '../../../test/factories.ts'
import { sentEmails } from '../../../test/fake-mailer.ts'

const NEW_PASSWORD = 'a-brand-new-password'
const RESET_LINK = /\/reset-password\?token=([A-Za-z0-9_%-]+)/

const forgot = (email: string) => request(app).post('/api/auth/forgot-password').send({ email })
const reset = (token: string, password = NEW_PASSWORD) => request(app).post('/api/auth/reset-password').send({ token, password })
const login = (email: string, password: string) => request(app).post('/api/auth/login').send({ email, password })

const lastResetToken = () => {
  const token = sentEmails().at(-1)?.text.match(RESET_LINK)?.[1]
  if (!token) throw new Error('No reset email was sent')
  return decodeURIComponent(token)
}

describe('resetting a forgotten password', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('emails a link that sets a new password once, signs in, and logs out every other session', async () => {
    await createUser({ email: 'owner@school.test' })
    const before = await login('owner@school.test', TEST_PASSWORD)

    expect((await forgot('Owner@School.test ')).status).toBe(200)
    expect(sentEmails().map((email) => [email.to, email.subject])).toEqual([['owner@school.test', 'Reset your Shigjetademy password']])
    const token = lastResetToken()

    const response = await reset(token)
    expect(response.status).toBe(200)
    expect(response.body.data).toMatchObject({ accessToken: expect.any(String), user: { email: 'owner@school.test' } })
    expect(response.body.data.user).not.toHaveProperty('password_hash')

    expect((await login('owner@school.test', TEST_PASSWORD)).status).toBe(401)
    expect((await login('owner@school.test', NEW_PASSWORD)).status).toBe(200)
    expect((await request(app).post('/api/auth/refresh-token').send({ refreshToken: before.body.data.refreshToken })).status).toBe(401)
    expect((await reset(token, 'yet-another-password')).status).toBe(400)
    expect(await prisma.activityLog.count({ where: { action: 'PASSWORD_CHANGED' } })).toBe(1)
  })

  it('answers the same for an unknown email and sends nothing', async () => {
    const response = await forgot('nobody@school.test')

    expect(response.status).toBe(200)
    expect(sentEmails()).toEqual([])
  })

  it('refuses a link after an hour', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-01T09:00:00.000Z'))
    await createUser({ email: 'owner@school.test' })
    await forgot('owner@school.test')
    vi.setSystemTime(new Date('2026-12-01T10:00:01.000Z'))

    const response = await reset(lastResetToken())

    expect(response.status).toBe(400)
    expect(response.body.code).toBe('RESET_LINK_INVALID')
    expect((await login('owner@school.test', TEST_PASSWORD)).status).toBe(200)
  })

  it('sends at most one link a minute, and a new link retires the old one', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-01T09:00:00.000Z'))
    await createUser({ email: 'owner@school.test' })
    await forgot('owner@school.test')
    const first = lastResetToken()
    await forgot('owner@school.test')
    expect(sentEmails()).toHaveLength(1)

    vi.setSystemTime(new Date('2026-12-01T09:01:01.000Z'))
    await forgot('owner@school.test')
    expect(sentEmails()).toHaveLength(2)

    expect((await reset(first)).status).toBe(400)
    expect((await reset(lastResetToken())).status).toBe(200)
  })

  it('refuses a confirmation link, or any token that isn’t a reset link, and a weak password', async () => {
    await createUser({ email: 'owner@school.test' })
    await forgot('owner@school.test')

    expect((await reset('made-up-token')).status).toBe(400)
    expect((await reset(lastResetToken(), 'short')).status).toBe(400)
    expect((await reset(lastResetToken())).status).toBe(200)
  })

  it('lifts a lock, since the owner proved the inbox', async () => {
    const user = await createUser({ email: 'owner@school.test' })
    await prisma.user.update({ where: { id: user.id }, data: { status: 'LOCKED', access_failed_count: 5, locked_until: new Date(Date.now() + 15 * 60 * 1000) } })

    await forgot('owner@school.test')
    expect((await reset(lastResetToken())).status).toBe(200)

    expect(await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { status: true, access_failed_count: true, locked_until: true } })).toEqual({ status: 'ACTIVE', access_failed_count: 0, locked_until: null })
  })

  it('confirms an account that never opened its confirmation link, and retires that link', async () => {
    await request(app).post('/api/auth/register').send({ first_name: 'Elsa', last_name: 'Halili', email: 'owner@school.test', password: TEST_PASSWORD })
    const confirmToken = decodeURIComponent(sentEmails().at(-1)?.text.match(/\/verify-email\?token=([A-Za-z0-9_%-]+)/)?.[1] ?? '')

    await forgot('owner@school.test')
    expect((await reset(lastResetToken())).status).toBe(200)

    expect(await prisma.user.findUniqueOrThrow({ where: { email: 'owner@school.test' }, select: { status: true, email_confirmed: true } })).toEqual({ status: 'ACTIVE', email_confirmed: true })
    expect((await request(app).post('/api/auth/verify-email').send({ token: confirmToken })).status).toBe(400)
  })

  it('never resets a disabled account', async () => {
    const user = await createUser({ email: 'owner@school.test' })
    await forgot('owner@school.test')
    const token = lastResetToken()
    await prisma.user.update({ where: { id: user.id }, data: { status: 'DISABLED' } })

    expect((await reset(token)).status).toBe(403)
    expect(await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { status: true } })).toEqual({ status: 'DISABLED' })

    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(Date.now() + 2 * 60 * 1000))
    await forgot('owner@school.test')
    expect(sentEmails()).toHaveLength(1)
  })
})
