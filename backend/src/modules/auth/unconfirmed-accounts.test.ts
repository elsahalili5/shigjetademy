import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createOrganization, createUser, TEST_PASSWORD } from '../../../test/factories.ts'
import { sentEmails } from '../../../test/fake-mailer.ts'
import { cleanupUnconfirmedAccounts } from './auth-jobs.ts'

const DAY_MS = 24 * 60 * 60 * 1000
const START = new Date('2026-12-01T09:00:00.000Z')

const at = (days: number) => vi.setSystemTime(new Date(START.getTime() + days * DAY_MS))

const register = (email: string, password = TEST_PASSWORD) => request(app).post('/api/auth/register').send({ first_name: 'Elsa', last_name: 'Halili', email, password })
const login = (email: string, password = TEST_PASSWORD) => request(app).post('/api/auth/login').send({ email, password })
const resend = (email: string) => request(app).post('/api/auth/resend-verification').send({ email })
const verify = (token: string) => request(app).post('/api/auth/verify-email').send({ token })

const lastLinkToken = () => decodeURIComponent(sentEmails().at(-1)?.text.match(/token=([A-Za-z0-9_%-]+)/)?.[1] ?? '')
const emails = async () => (await prisma.user.findMany({ orderBy: { email: 'asc' }, select: { email: true } })).map((user) => user.email)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  at(0)
})

afterEach(() => {
  vi.useRealTimers()
})

describe('removing accounts whose email was never confirmed', () => {
  it('deletes a sign-up left unconfirmed for more than 7 days, and keeps a younger one', async () => {
    await register('old@school.test')
    at(3)
    await register('young@school.test')

    at(7.01)
    await cleanupUnconfirmedAccounts()

    expect(await emails()).toEqual(['young@school.test'])
  })

  it('never deletes a confirmed account, an existing user or anyone in an organization, however old', async () => {
    await register('confirmed@school.test')
    await verify(lastLinkToken())
    await createUser({ email: 'existing@school.test' })
    // A waiting account that somehow belongs to an organization is kept too
    const member = await prisma.user.create({ data: { first_name: 'M', last_name: 'M', email: 'member@school.test', password_hash: 'x', status: 'PENDING' } })
    await createOrganization({ name: 'Oxford Academy', ownerId: member.id })

    at(30)
    await cleanupUnconfirmedAccounts()

    expect(await emails()).toEqual(['confirmed@school.test', 'existing@school.test', 'member@school.test'])
  })

  it('gives someone who forgot another 7 days from each new link they ask for, and only the newest link works', async () => {
    await register('forgot@school.test')
    const firstLink = lastLinkToken()

    at(6)
    await resend('forgot@school.test')
    const secondLink = lastLinkToken()
    expect((await verify(firstLink)).status).toBe(400)

    // Past the first 7 days, but the link from day 6 keeps the account
    at(10)
    await cleanupUnconfirmedAccounts()
    expect(await emails()).toEqual(['forgot@school.test'])

    // That link has run out (24 hours), so they ask again
    expect((await verify(secondLink)).status).toBe(400)
    await resend('forgot@school.test')
    expect((await verify(lastLinkToken())).status).toBe(200)
    expect((await login('forgot@school.test')).status).toBe(200)

    at(40)
    await cleanupUnconfirmedAccounts()
    expect(await emails()).toEqual(['forgot@school.test'])
  })

  it('lets the owner sign up again once their old sign-up is gone; the address still has to be confirmed from its inbox', async () => {
    await register('gone@school.test')
    at(8)
    await cleanupUnconfirmedAccounts()
    expect(await emails()).toEqual([])

    expect((await register('gone@school.test')).body.data).toEqual({ status: 'VERIFY_EMAIL', email: 'gone@school.test' })
    expect((await login('gone@school.test')).body.code).toBe('EMAIL_NOT_VERIFIED')
    expect((await verify(lastLinkToken())).status).toBe(200)
  })

  it('doesn’t let wrong passwords turn a waiting account into an active one when the lock lifts', async () => {
    await register('waiting@school.test')
    for (let attempt = 0; attempt < 5; attempt += 1) await login('waiting@school.test', 'wrong-password')
    expect((await login('waiting@school.test')).body.error).toBe('Too many failed attempts. Try again in 15 minutes.')

    at(0.02)
    const afterLock = await login('waiting@school.test')
    expect(afterLock.status).toBe(403)
    expect(afterLock.body.code).toBe('EMAIL_NOT_VERIFIED')
    expect(await prisma.user.findUniqueOrThrow({ where: { email: 'waiting@school.test' }, select: { status: true } })).toEqual({ status: 'PENDING' })
  })
})
