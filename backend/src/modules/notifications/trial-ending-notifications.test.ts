import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import type { OrganizationStatus } from '@generated/prisma/enums.ts'
import { createOrganization, createUser, loginAs } from '../../../test/factories.ts'
import * as createPlatformNotificationsModule from './create-platform-notifications.ts'
import { notifyTrialEndingOrganizations } from './trial-ending-notifications.ts'
import { getTrialEndingSourceId } from './utils/get-trial-ending-source-id.ts'

const DAY_MS = 86_400_000

const NOW = new Date('2026-11-29T12:00:00.000Z')

const daysFromNow = (days: number) => new Date(NOW.getTime() + days * DAY_MS)

let ownerId: string

const addOrganization = async ({ name, trialEndsAt, status = 'ACTIVE' }: { name: string; trialEndsAt: Date | null; status?: OrganizationStatus }) => {
  const organization = await createOrganization({ name, ownerId })
  return prisma.organization.update({ where: { id: organization.id }, data: { trial_ends_at: trialEndsAt, status } })
}

const setTrial = (organizationId: string, trialEndsAt: Date) => prisma.organization.update({ where: { id: organizationId }, data: { trial_ends_at: trialEndsAt } })

const trialRows = () => prisma.notification.findMany({ where: { type: 'ORGANIZATION_TRIAL_ENDING' }, orderBy: [{ title: 'asc' }, { created_at: 'asc' }] })

const run = (now = NOW) => notifyTrialEndingOrganizations({ now })

beforeEach(async () => {
  ownerId = (await createUser({ email: 'owner@oxford.test' })).id
  await createUser({ email: 'admin@platform.test', isPlatformAdmin: true })
  await createUser({ email: 'other@platform.test', isPlatformAdmin: true })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('notifyTrialEndingOrganizations', () => {
  it('notifies every active platform admin of a trial ending in 3 days, with the plain end date and the client page', async () => {
    const oxford = await addOrganization({ name: 'Oxford Academy', trialEndsAt: daysFromNow(3) })
    const inactive = await createUser({ email: 'inactive@platform.test', isPlatformAdmin: true })
    await prisma.user.update({ where: { id: inactive.id }, data: { status: 'DISABLED' } })
    await createUser({ email: 'teacher@school.test' })

    await run()

    const rows = await trialRows()
    expect(rows).toHaveLength(2)
    expect(rows.every((row) => row.title === 'Trial ending soon: Oxford Academy' && row.body === 'The trial ends on 2026-12-02.' && row.link === `/dashboard/clients/${oxford.id}`)).toBe(true)
    const admins = await prisma.user.findMany({ where: { email: { in: ['admin@platform.test', 'other@platform.test'] } } })
    expect(rows.map((row) => row.user_id).sort()).toEqual(admins.map((admin) => admin.id).sort())
  })

  it('shows up in the admin’s bell through the endpoint, and not in a school bell', async () => {
    const oxford = await addOrganization({ name: 'Oxford Academy', trialEndsAt: daysFromNow(3) })
    await run()

    const platform = await request(app).get('/api/platform/notifications').set('Authorization', await loginAs('admin@platform.test'))
    const school = await request(app).get(`/api/organizations/${oxford.id}/notifications`).set('Authorization', await loginAs('owner@oxford.test'))

    expect(platform.body.data).toEqual([expect.objectContaining({ type: 'ORGANIZATION_TRIAL_ENDING', title: 'Trial ending soon: Oxford Academy' })])
    expect(school.body.data).toEqual([])
  })

  it('includes a trial ending exactly 7 days from now and leaves out one a millisecond later', async () => {
    await addOrganization({ name: 'a-on-the-edge', trialEndsAt: daysFromNow(7) })
    await addOrganization({ name: 'b-just-outside', trialEndsAt: new Date(daysFromNow(7).getTime() + 1) })
    await addOrganization({ name: 'c-ending-now', trialEndsAt: NOW })

    await run()

    expect(new Set((await trialRows()).map((row) => row.title))).toEqual(new Set(['Trial ending soon: a-on-the-edge']))
  })

  it('skips ended trials, no trial, and organizations that are not active', async () => {
    await addOrganization({ name: 'ended', trialEndsAt: daysFromNow(-1) })
    await addOrganization({ name: 'none', trialEndsAt: null })
    await addOrganization({ name: 'suspended', trialEndsAt: daysFromNow(3), status: 'SUSPENDED' })
    await addOrganization({ name: 'deactivated', trialEndsAt: daysFromNow(3), status: 'DEACTIVATED' })

    await run()

    expect(await trialRows()).toEqual([])
  })

  it('sends nothing for a trial extended to 30 days before the job runs', async () => {
    const oxford = await addOrganization({ name: 'Oxford Academy', trialEndsAt: daysFromNow(3) })
    await setTrial(oxford.id, daysFromNow(30))

    await run()

    expect(await trialRows()).toEqual([])
  })

  it('uses the new end date for a trial extended but still inside the window', async () => {
    const oxford = await addOrganization({ name: 'Oxford Academy', trialEndsAt: daysFromNow(2) })
    await setTrial(oxford.id, daysFromNow(5))

    await run()

    const rows = await trialRows()
    expect(rows.map((row) => row.body)).toEqual(['The trial ends on 2026-12-04.', 'The trial ends on 2026-12-04.'])
    expect(rows[0]?.source_id).toBe(getTrialEndingSourceId({ organizationId: oxford.id, trialEndsAt: daysFromNow(5) }))
  })

  it('keeps the old notice and sends no new one when a notified trial is extended beyond the window', async () => {
    const oxford = await addOrganization({ name: 'Oxford Academy', trialEndsAt: daysFromNow(3) })
    await run()
    const before = await trialRows()

    await setTrial(oxford.id, daysFromNow(30))
    await run()

    expect((await trialRows()).map((row) => row.id)).toEqual(before.map((row) => row.id))
  })

  it('notifies again when a notified trial is extended and later comes inside the window with a new end date', async () => {
    const oxford = await addOrganization({ name: 'Oxford Academy', trialEndsAt: daysFromNow(3) })
    await run()
    await setTrial(oxford.id, daysFromNow(30))
    await run()

    await run(daysFromNow(25))

    const rows = await trialRows()
    expect(rows).toHaveLength(4)
    expect(new Set(rows.map((row) => row.source_id)).size).toBe(2)
  })

  it('adds nothing when it runs again the same day or the next day', async () => {
    await addOrganization({ name: 'Oxford Academy', trialEndsAt: daysFromNow(3) })

    await run()
    await run()
    await run(daysFromNow(1))

    expect(await trialRows()).toHaveLength(2)
  })

  it('leaves one row per admin and end date when two runs overlap', async () => {
    await addOrganization({ name: 'Oxford Academy', trialEndsAt: daysFromNow(3) })
    await addOrganization({ name: 'Yllka Kindergarten', trialEndsAt: daysFromNow(4) })

    await Promise.all([run(), run()])

    expect(await trialRows()).toHaveLength(4)
  })

  it('carries on with the other organizations when one fails', async () => {
    await addOrganization({ name: 'a-first', trialEndsAt: daysFromNow(3) })
    await addOrganization({ name: 'b-second', trialEndsAt: daysFromNow(4) })
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const original = createPlatformNotificationsModule.createPlatformNotifications
    vi.spyOn(createPlatformNotificationsModule, 'createPlatformNotifications').mockImplementationOnce(() => Promise.reject(new Error('boom'))).mockImplementation(original)

    await run()

    expect(consoleError).toHaveBeenCalledTimes(1)
    expect((await trialRows()).length).toBe(2)
  })
})
