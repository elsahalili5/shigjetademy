import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '@lib/prisma.ts'
import { createOrganization, createUser } from '../../../test/factories.ts'
import { SWEEP_BATCH_SIZE, sweepScheduledAnnouncements } from './announcement-sweep.ts'
import { MAX_SWEEPS_PER_TICK, cleanupOldNotifications, notificationJobs, notifyDueAnnouncements } from './notification-jobs.ts'

// Delegates to the real sweep unless a test replaces it
vi.mock('./announcement-sweep.ts', async (importOriginal) => {
  const original = await importOriginal<typeof import('./announcement-sweep.ts')>()
  return { ...original, sweepScheduledAnnouncements: vi.fn(original.sweepScheduledAnnouncements) }
})

const ONE_DAY_MS = 86_400_000

const RETENTION_DAYS = 90

const NOW = new Date('2026-11-28T12:00:00.000Z')

type Member = { organizationId: string; membershipId: string }

const addMember = async (key: string): Promise<Member> => {
  const owner = await createUser({ email: `${key}-owner@test.dev` })
  const organization = await createOrganization({ name: `School ${key}`, ownerId: owner.id })
  const membership = await prisma.membership.findFirstOrThrow({ where: { organization_id: organization.id, user_id: owner.id } })
  return { organizationId: organization.id, membershipId: membership.id }
}

const addNotification = ({ member, createdAt, title }: { member: Member; createdAt: Date; title: string }) =>
  prisma.notification.create({
    data: { organization_id: member.organizationId, membership_id: member.membershipId, type: 'ANNOUNCEMENT', title, body: 'Body', link: '/announcements', source_id: crypto.randomUUID(), created_at: createdAt },
  })

const titlesLeft = async () => (await prisma.notification.findMany({ orderBy: { title: 'asc' } })).map((notification) => notification.title)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.mocked(sweepScheduledAnnouncements).mockClear()
})

describe('cleanupOldNotifications', () => {
  it('deletes notifications older than 90 days across organizations and keeps the rest', async () => {
    const oxford = await addMember('oxford')
    const yllka = await addMember('yllka')
    const cutoff = NOW.getTime() - RETENTION_DAYS * ONE_DAY_MS
    await addNotification({ member: oxford, title: 'a-just-over', createdAt: new Date(cutoff - 1) })
    await addNotification({ member: oxford, title: 'b-exactly-90-days', createdAt: new Date(cutoff) })
    await addNotification({ member: oxford, title: 'c-recent', createdAt: new Date(NOW.getTime() - ONE_DAY_MS) })
    await addNotification({ member: yllka, title: 'd-ancient', createdAt: new Date(NOW.getTime() - 400 * ONE_DAY_MS) })
    await addNotification({ member: yllka, title: 'e-89-days', createdAt: new Date(NOW.getTime() - 89 * ONE_DAY_MS) })

    await cleanupOldNotifications()

    expect(await titlesLeft()).toEqual(['b-exactly-90-days', 'c-recent', 'e-89-days'])
    expect(console.log).toHaveBeenCalledWith('Deleted 2 notifications past their retention period')
  })

  it('logs nothing when nothing is old', async () => {
    const oxford = await addMember('oxford')
    await addNotification({ member: oxford, title: 'recent', createdAt: NOW })

    await cleanupOldNotifications()

    expect(await titlesLeft()).toEqual(['recent'])
    expect(console.log).not.toHaveBeenCalled()
  })
})

describe('notifyDueAnnouncements', () => {
  const sweep = vi.mocked(sweepScheduledAnnouncements)

  it('sweeps again while batches are full and stops at the first partial one', async () => {
    sweep.mockResolvedValueOnce(SWEEP_BATCH_SIZE).mockResolvedValueOnce(SWEEP_BATCH_SIZE).mockResolvedValueOnce(3)

    await notifyDueAnnouncements()

    expect(sweep).toHaveBeenCalledTimes(3)
  })

  it('sweeps once when the first batch is empty', async () => {
    sweep.mockResolvedValueOnce(0)

    await notifyDueAnnouncements()

    expect(sweep).toHaveBeenCalledTimes(1)
  })

  it('passes a fresh now to every sweep', async () => {
    sweep.mockImplementationOnce(async () => {
      vi.setSystemTime(new Date(NOW.getTime() + 5000))
      return SWEEP_BATCH_SIZE
    }).mockResolvedValueOnce(0)

    await notifyDueAnnouncements()

    expect(sweep.mock.calls.map(([params]) => params.now.getTime())).toEqual([NOW.getTime(), NOW.getTime() + 5000])
  })

  it('ends the tick with the error when a sweep throws', async () => {
    const error = new Error('db down')
    sweep.mockResolvedValueOnce(SWEEP_BATCH_SIZE).mockRejectedValueOnce(error)

    await expect(notifyDueAnnouncements()).rejects.toBe(error)

    expect(sweep).toHaveBeenCalledTimes(2)
  })

  it('stops at the iteration cap when every batch is full', async () => {
    sweep.mockResolvedValue(SWEEP_BATCH_SIZE)

    await notifyDueAnnouncements()

    expect(sweep).toHaveBeenCalledTimes(MAX_SWEEPS_PER_TICK)
    sweep.mockReset()
  })

  it('drains a backlog bigger than one batch against the database, notifying each announcement once', async () => {
    const owner = await createUser({ email: 'owner@oxford.test' })
    const student = await createUser({ email: 'student@oxford.test' })
    const organization = await createOrganization({ name: 'Oxford', ownerId: owner.id, members: [{ userId: student.id, role: 'STUDENT' }] })
    const ownerMembership = await prisma.membership.findFirstOrThrow({ where: { organization_id: organization.id, user_id: owner.id } })
    const dueAt = new Date(NOW.getTime() - 60_000)
    const base = { organization_id: organization.id, author_membership_id: ownerMembership.id, body: 'Details', audience_kind: 'SCHOOL', status: 'SCHEDULED', publish_at: dueAt } as const
    await prisma.announcement.createMany({ data: Array.from({ length: SWEEP_BATCH_SIZE + 5 }, (_, index) => ({ ...base, title: `Due ${index}` })) })
    await prisma.announcement.create({ data: { ...base, title: 'Later', publish_at: new Date(NOW.getTime() + ONE_DAY_MS) } })

    await notifyDueAnnouncements()
    await notifyDueAnnouncements()

    expect(await prisma.announcement.count({ where: { notified_at: { not: null } } })).toBe(SWEEP_BATCH_SIZE + 5)
    expect((await prisma.announcement.findFirstOrThrow({ where: { title: 'Later' } })).notified_at).toBeNull()
    expect(await prisma.notification.count()).toBe(SWEEP_BATCH_SIZE + 5)
  })
})

describe('notificationJobs', () => {
  it('runs the cleanup and the trial notices nightly at 03:00 and the sweep every minute, all on start', () => {
    expect(notificationJobs.map(({ name, schedule }) => ({ name, schedule }))).toEqual([
      { name: 'cleanupOldNotifications', schedule: { kind: 'daily', hour: 3, minute: 0, runOnStart: true } },
      { name: 'notifyTrialEnding', schedule: { kind: 'daily', hour: 3, minute: 0, runOnStart: true } },
      { name: 'notifyDueAnnouncements', schedule: { kind: 'every', intervalMs: 60_000, runOnStart: true } },
    ])
  })
})
