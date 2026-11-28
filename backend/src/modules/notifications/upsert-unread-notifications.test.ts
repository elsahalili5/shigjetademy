import { randomUUID } from 'node:crypto'
import pg from 'pg'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '@lib/prisma.ts'
import type { Prisma } from '@generated/prisma/client.ts'
import { createOrganization, createUser } from '../../../test/factories.ts'
import type { NewNotification } from './create-notifications.ts'
import { upsertUnreadNotifications } from './upsert-unread-notifications.ts'

const WAIT_POLL_MS = 20
const WAIT_LIMIT_MS = 5000

let organizationId: string
let membershipId: string
let conversationId: string
let lockHolder: pg.Client

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const message = (text: string): NewNotification => ({
  organizationId,
  membershipId,
  type: 'INBOX_MESSAGE',
  title: `Title ${text}`,
  body: text,
  link: `/dashboard/inbox?conversation=${conversationId}`,
  sourceId: conversationId,
})

const rows = () => prisma.notification.findMany({ where: { membership_id: membershipId }, orderBy: { created_at: 'asc' } })

/** Resolves once a backend is blocked on a lock inside the upsert, so the test knows the statement really started and waits */
const waitForBlockedUpsert = async () => {
  for (let waited = 0; waited < WAIT_LIMIT_MS; waited += WAIT_POLL_MS) {
    const blocked = await prisma.$queryRaw<{ pid: number }[]>`
      SELECT pid FROM pg_stat_activity
      WHERE datname = current_database() AND wait_event_type = 'Lock' AND query LIKE '%ON CONFLICT%' AND pid <> pg_backend_pid()`
    if (blocked.length > 0) return
    await sleep(WAIT_POLL_MS)
  }
  throw new Error('The upsert never blocked on the row lock')
}

beforeEach(async () => {
  const owner = await createUser({ email: 'owner@oxford.test' })
  const gent = await createUser({ email: 'gent@oxford.test' })
  const organization = await createOrganization({ name: 'Oxford Academy', ownerId: owner.id, members: [{ userId: gent.id, role: 'GUARDIAN' }] })
  organizationId = organization.id
  membershipId = (await prisma.membership.findFirstOrThrow({ where: { organization_id: organizationId, user_id: gent.id } })).id
  conversationId = randomUUID()
  lockHolder = new pg.Client({ connectionString: process.env.DATABASE_URL })
  await lockHolder.connect()
})

afterEach(async () => {
  await lockHolder.query('ROLLBACK')
  await lockHolder.end()
})

describe('upsertUnreadNotifications', () => {
  it('refreshes the unread notification of the conversation with the newest text', async () => {
    await prisma.$transaction((tx) => upsertUnreadNotifications({ tx, notifications: [message('First')] }))
    const [first] = await rows()

    await prisma.$transaction((tx) => upsertUnreadNotifications({ tx, notifications: [message('Second')] }))

    const stored = await rows()
    expect(stored).toHaveLength(1)
    expect(stored[0]).toMatchObject({ id: first.id, body: 'Second', read_at: null })
    expect(stored[0].created_at.getTime()).toBeGreaterThan(first.created_at.getTime())
  })

  // Postgres sends the upsert back to the conflict check once the row it waited on is read, and the read row no longer conflicts (the unique index only holds unread rows)
  it.each([
    ['holds the lock with SELECT FOR UPDATE before reading it', ['SELECT 1 FROM "Notification" WHERE id = $1 FOR UPDATE', 'UPDATE "Notification" SET read_at = now() WHERE id = $1']],
    ['reads it in an open transaction', ['UPDATE "Notification" SET read_at = now() WHERE id = $1']],
  ])('keeps the notification read while the upsert waits on its lock as it was, and adds a new unread one, when the reader %s', async (_name, statements) => {
    await prisma.$transaction((tx) => upsertUnreadNotifications({ tx, notifications: [message('First')] }))
    const [original] = await rows()

    await lockHolder.query('BEGIN')
    await lockHolder.query(statements[0], [original.id])
    let isWriterDone = false
    const writer = prisma.$transaction((tx) => upsertUnreadNotifications({ tx, notifications: [message('Second')] }))
    void writer.then(() => (isWriterDone = true))
    await waitForBlockedUpsert()
    expect(isWriterDone).toBe(false)
    for (const statement of statements.slice(1)) await lockHolder.query(statement, [original.id])
    await lockHolder.query('COMMIT')
    await writer

    const stored = await rows()
    expect(stored).toHaveLength(2)
    expect(stored.filter((row) => row.read_at === null)).toHaveLength(1)
    const [read, unread] = stored
    expect(read).toMatchObject({ id: original.id, title: original.title, body: 'First', link: original.link })
    expect(read.read_at).not.toBeNull()
    expect(read.created_at).toEqual(original.created_at)
    expect(unread).toMatchObject({ title: 'Title Second', body: 'Second', read_at: null })
    expect(unread.id).not.toBe(original.id)
  })

  it('sends only the recipients that got no id back into another pass', async () => {
    const [firstSent, secondSent] = [message('For both'), { ...message('For both'), membershipId: randomUUID() }]
    const answers = [[{ membership_id: firstSent.membershipId }], [{ membership_id: secondSent.membershipId }]]
    const sent: Prisma.Sql[] = []

    await prisma.$transaction((tx) => {
      const fake = new Proxy(tx, {
        get: (target, property) => {
          if (property !== '$queryRaw') return Reflect.get(target, property)
          return (query: Prisma.Sql) => {
            sent.push(query)
            return Promise.resolve(answers[sent.length - 1])
          }
        },
      })
      return upsertUnreadNotifications({ tx: fake, notifications: [firstSent, secondSent] })
    })

    expect(sent).toHaveLength(2)
    expect(sent[0].values).toEqual(expect.arrayContaining([firstSent.membershipId, secondSent.membershipId]))
    expect(sent[1].values).toContain(secondSent.membershipId)
    expect(sent[1].values).not.toContain(firstSent.membershipId)
  })

  it('inserts a new unread notification in one statement when the read was committed before the upsert started', async () => {
    await prisma.$transaction((tx) => upsertUnreadNotifications({ tx, notifications: [message('First')] }))
    await prisma.notification.updateMany({ where: { membership_id: membershipId }, data: { read_at: new Date() } })

    await prisma.$transaction((tx) => upsertUnreadNotifications({ tx, notifications: [message('Second')] }))

    const stored = await rows()
    expect(stored.map((row) => [row.body, row.read_at === null])).toEqual([
      ['First', false],
      ['Second', true],
    ])
  })

  it('throws and stores nothing of the transaction when the notifications still are not written after every attempt', async () => {
    let statements = 0
    const failing = prisma.$transaction(async (tx) => {
      await tx.notification.create({ data: { organization_id: organizationId, membership_id: membershipId, type: 'ANNOUNCEMENT', title: 'Inside', body: 'Inside', link: '/x', source_id: randomUUID() } })
      // A statement that never returns an id for the recipient, as when every pass finds the row read in between
      const neverWrites = new Proxy(tx, {
        get: (target, property) => {
          if (property !== '$queryRaw') return Reflect.get(target, property)
          return () => {
            statements += 1
            return Promise.resolve([])
          }
        },
      })
      await upsertUnreadNotifications({ tx: neverWrites, notifications: [message('Lost')] })
    })

    await expect(failing).rejects.toThrow('Could not write the unread notifications')
    expect(statements).toBe(3)
    expect(await rows()).toEqual([])
  })
})
