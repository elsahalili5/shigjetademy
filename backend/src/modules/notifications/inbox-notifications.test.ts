import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { NotificationItem } from '@shigjetademy/shared/notifications'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import type { Prisma } from '@generated/prisma/client.ts'
import type { MemberRole } from '@generated/prisma/enums.ts'
import { createCourse, createOrganization, createUser, loginAs } from '../../../test/factories.ts'
import { NotificationEvents } from './notification-events.ts'

type MemberKey = 'owner' | 'admin' | 'arben' | 'alba' | 'gent' | 'gigi'

const ROLE_OF: Record<MemberKey, MemberRole> = { owner: 'OWNER', admin: 'ADMIN', arben: 'LECTURER', alba: 'STUDENT', gent: 'GUARDIAN', gigi: 'GUARDIAN' }

const MEMBER_KEYS = Object.keys(ROLE_OF) as MemberKey[]

const emailOf = (key: MemberKey) => `${key}@oxford.test`

const INBOX_PAGE = '/dashboard/inbox'

const RACE_ROUNDS = 8

let organizationId: string
let yllkaOrganizationId: string
const membershipIds = {} as Record<MemberKey, string>
const yllkaMembershipIds = {} as Record<string, string>

const authed = (key: MemberKey) => loginAs(emailOf(key))

const inboxBase = (orgId = organizationId) => `/api/organizations/${orgId}/inbox`

const notificationsBase = (orgId = organizationId) => `/api/organizations/${orgId}/notifications`

const startConversation = async ({ from, to, body = 'Hello there' }: { from: MemberKey; to: MemberKey; body?: string }) =>
  request(app).post(`${inboxBase()}/conversations`).set('Authorization', await authed(from)).send({ recipient_membership_id: membershipIds[to], body })

const sendInto = async ({ from, conversationId, body = 'Another one' }: { from: MemberKey; conversationId: string; body?: string }) =>
  request(app).post(`${inboxBase()}/conversations/${conversationId}/messages`).set('Authorization', await authed(from)).send({ body })

const open = async ({ from, to, body }: { from: MemberKey; to: MemberKey; body?: string }) => {
  const response = await startConversation({ from, to, body })
  expect(response.status, JSON.stringify(response.body)).toBe(201)
  return response.body.data.conversation_id as string
}

const listOf = async ({ key, orgId = organizationId }: { key: MemberKey; orgId?: string }) => {
  const response = await request(app).get(notificationsBase(orgId)).set('Authorization', await authed(key))
  expect(response.status, JSON.stringify(response.body)).toBe(200)
  return response.body.data as NotificationItem[]
}

const unreadCountOf = async (key: MemberKey) => {
  const response = await request(app).get(`${notificationsBase()}/unread-count`).set('Authorization', await authed(key))
  return response.body.data.count as number
}

const markRead = async ({ key, notificationId }: { key: MemberKey; notificationId: string }) =>
  request(app).patch(`${notificationsBase()}/${notificationId}/read`).set('Authorization', await authed(key))

const rowsOf = (key: MemberKey, conversationId?: string) =>
  prisma.notification.findMany({ where: { membership_id: membershipIds[key], type: 'INBOX_MESSAGE', ...(conversationId ? { source_id: conversationId } : {}) }, orderBy: { created_at: 'asc' } })

const notifiedKeys = async (conversationId: string) => {
  const rows = await prisma.notification.findMany({ where: { type: 'INBOX_MESSAGE', source_id: conversationId } })
  return rows.flatMap((row) => MEMBER_KEYS.filter((key) => membershipIds[key] === row.membership_id)).sort()
}

beforeEach(async () => {
  vi.restoreAllMocks()
  const users = {} as Record<MemberKey, { id: string }>
  for (const key of MEMBER_KEYS) {
    users[key] = await createUser({ email: emailOf(key) })
    await prisma.user.update({ where: { id: users[key].id }, data: { first_name: key[0].toUpperCase() + key.slice(1), last_name: 'Person' } })
  }
  const outsider = await createUser({ email: 'owner@yllka.test' })
  const organization = await createOrganization({
    name: 'Oxford Academy',
    ownerId: users.owner.id,
    members: MEMBER_KEYS.filter((key) => key !== 'owner').map((key) => ({ userId: users[key].id, role: ROLE_OF[key] })),
  })
  organizationId = organization.id
  // Admin and Alba are in another school as well
  const yllka = await createOrganization({
    name: 'Yllka Kindergarten',
    ownerId: outsider.id,
    members: [
      { userId: users.admin.id, role: 'ADMIN' },
      { userId: users.alba.id, role: 'STUDENT' },
    ],
  })
  yllkaOrganizationId = yllka.id
  for (const membership of await prisma.membership.findMany({ where: { organization_id: organizationId } })) {
    const key = MEMBER_KEYS.find((candidate) => users[candidate].id === membership.user_id)
    if (key) membershipIds[key] = membership.id
  }
  for (const membership of await prisma.membership.findMany({ where: { organization_id: yllkaOrganizationId } })) {
    yllkaMembershipIds[membership.user_id] = membership.id
  }
  const lecturer = await prisma.lecturer.create({ data: { organization_id: organizationId, first_name: 'Arben', last_name: 'Person', employment_type: 'FULL_TIME', user_id: users.arben.id } })
  const student = await prisma.student.create({ data: { organization_id: organizationId, first_name: 'Alba', last_name: 'Person', student_number: 'STU-1', user_id: users.alba.id } })
  await prisma.guardian.create({ data: { organization_id: organizationId, first_name: 'Gent', last_name: 'Person', user_id: users.gent.id, students: { create: [{ student_id: student.id, relationship: 'MOTHER' }] } } })
  await prisma.guardian.create({ data: { organization_id: organizationId, first_name: 'Gigi', last_name: 'Person', user_id: users.gigi.id } })
  const course = await createCourse({ organizationId, name: 'Mathematics' })
  const year = await prisma.academicYear.create({ data: { organization_id: organizationId, name: '2026–27', start_date: new Date('2026-09-01'), end_date: new Date('2027-06-30'), is_current: true } })
  const group = await prisma.group.create({ data: { organization_id: organizationId, course_id: course.id, name: 'Group A', academic_year_id: year.id } })
  await prisma.groupLecturerAssignment.create({ data: { group_id: group.id, lecturer_id: lecturer.id, start_date: new Date('2020-01-01'), end_date: null } })
  await prisma.groupEnrolment.create({ data: { group_id: group.id, student_id: student.id, enrolled_on: new Date('2020-01-01') } })
})

describe('who a message notifies', () => {
  // Every pairing the inbox permits (owner and student never message each other), both ways round
  const PAIRS: [MemberKey, MemberKey][] = [
    ['owner', 'admin'],
    ['owner', 'arben'],
    ['owner', 'gent'],
    ['admin', 'arben'],
    ['admin', 'alba'],
    ['admin', 'gent'],
    ['arben', 'alba'],
    ['arben', 'gent'],
    ['alba', 'admin'],
  ]
  const BOTH_WAYS = PAIRS.flatMap(([first, second]) => [
    [first, second],
    [second, first],
  ]) as [MemberKey, MemberKey][]

  it.each(BOTH_WAYS)('%s starting a conversation with %s notifies only the other person', async (from, to) => {
    const conversationId = await open({ from, to })

    expect(await notifiedKeys(conversationId)).toEqual([to])
    expect(await rowsOf(from)).toEqual([])
  })

  it.each(BOTH_WAYS)('%s sending into an existing conversation with %s notifies only the other person', async (from, to) => {
    const conversationId = await open({ from: to, to: from, body: 'First' })
    await prisma.notification.deleteMany({})

    expect((await sendInto({ from, conversationId, body: 'Reply' })).status).toBe(201)

    expect(await notifiedKeys(conversationId)).toEqual([to])
  })

  it('shows the sender’s name and the start of the message on one line, cut like an announcement', async () => {
    const conversationId = await open({ from: 'arben', to: 'alba', body: `Line one\n\n  line   two ${'x'.repeat(300)}` })

    const [item] = await listOf({ key: 'alba' })

    expect(item.type).toBe('INBOX_MESSAGE')
    expect(item.title).toBe('New message from Arben Person')
    expect(item.body.startsWith('Line one line two xxx')).toBe(true)
    expect(item.body).not.toContain('\n')
    expect(item.body.length).toBeLessThanOrEqual(140)
    expect(item.body.endsWith('…')).toBe(true)
    expect(conversationId).toBeTruthy()
  })

  it.each([
    ['admin', 'owner'],
    ['owner', 'admin'],
    ['admin', 'arben'],
    ['arben', 'alba'],
    ['owner', 'gent'],
  ] as const)('links a %s’s message to a %s to the inbox and stores the conversation as the source', async (from, to) => {
    const conversationId = await open({ from, to })

    const [row] = await rowsOf(to)

    expect(row.source_id).toBe(conversationId)
    expect(row.link).toBe(`${INBOX_PAGE}?conversation=${conversationId}`)
  })

  it('notifies nobody when the recipient can no longer be messaged', async () => {
    const conversationId = await open({ from: 'owner', to: 'gent' })
    await prisma.notification.deleteMany({})
    await prisma.membership.update({ where: { id: membershipIds.gent }, data: { status: 'REMOVED' } })

    const response = await sendInto({ from: 'owner', conversationId })

    expect(response.status).toBe(403)
    expect(await prisma.notification.count()).toBe(0)
    expect(await prisma.message.count({ where: { conversation_id: conversationId } })).toBe(1)
  })

  it('notifies nobody when student messaging is turned off', async () => {
    const conversationId = await open({ from: 'admin', to: 'alba' })
    await prisma.notification.deleteMany({})
    await prisma.organizationSettings.upsert({
      where: { organization_id: organizationId },
      update: { student_messaging_enabled: false },
      create: { organization_id: organizationId, time_zone: 'Europe/Belgrade', student_messaging_enabled: false },
    })

    const response = await sendInto({ from: 'admin', conversationId })

    expect(response.status).toBe(403)
    expect(await prisma.notification.count()).toBe(0)
  })

  it('notifies nobody when a recipient’s membership or login is inactive, even if the message is stored', async () => {
    const conversationId = await open({ from: 'owner', to: 'gent' })
    await prisma.notification.deleteMany({})
    // A recipient who goes inactive between the permission check and the write: the event itself must skip them
    await prisma.membership.update({ where: { id: membershipIds.gent }, data: { status: 'REMOVED' } })

    await prisma.$transaction((tx) => NotificationEvents.inboxMessageSent({ tx, organizationId, conversationId, senderMembershipId: membershipIds.owner, body: 'Hi' }))
    expect(await prisma.notification.count()).toBe(0)

    await prisma.membership.update({ where: { id: membershipIds.gent }, data: { status: 'ACTIVE' } })
    const gent = await prisma.membership.findUniqueOrThrow({ where: { id: membershipIds.gent } })
    await prisma.user.update({ where: { id: gent.user_id }, data: { status: 'DISABLED' } })
    await prisma.$transaction((tx) => NotificationEvents.inboxMessageSent({ tx, organizationId, conversationId, senderMembershipId: membershipIds.owner, body: 'Hi' }))

    expect(await prisma.notification.count()).toBe(0)
  })
})

describe('one unread notification per conversation', () => {
  it('updates the unread notification with the newest message and brings it to the top', async () => {
    const conversationId = await open({ from: 'owner', to: 'gent', body: 'First' })
    const other = await open({ from: 'admin', to: 'gent', body: 'Other thread' })
    const [first] = await rowsOf('gent', conversationId)

    await sendInto({ from: 'owner', conversationId, body: 'Second' })

    const rows = await rowsOf('gent', conversationId)
    expect(rows).toHaveLength(1)
    expect(rows[0].id).toBe(first.id)
    expect(rows[0].read_at).toBeNull()
    expect(rows[0].created_at.getTime()).toBeGreaterThan(first.created_at.getTime())
    const list = await listOf({ key: 'gent' })
    expect(list.map((item) => item.body)).toEqual(['Second', 'Other thread'])
    expect(await unreadCountOf('gent')).toBe(2)
    expect(other).toBeTruthy()
  })

  it('keeps the count at one for many messages in a row', async () => {
    const conversationId = await open({ from: 'owner', to: 'gent' })
    await sendInto({ from: 'owner', conversationId })
    await sendInto({ from: 'owner', conversationId })

    expect(await unreadCountOf('gent')).toBe(1)
  })

  it('starts a new unread notification after the last one was read, leaving the read one as it was', async () => {
    const conversationId = await open({ from: 'owner', to: 'gent', body: 'First' })
    const [first] = await rowsOf('gent', conversationId)
    expect((await markRead({ key: 'gent', notificationId: first.id })).status).toBe(200)
    const [read] = await rowsOf('gent', conversationId)

    await sendInto({ from: 'owner', conversationId, body: 'Second' })

    const rows = await rowsOf('gent', conversationId)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({ id: first.id, body: 'First', read_at: read.read_at })
    expect(rows[1]).toMatchObject({ body: 'Second', read_at: null })
    expect(await unreadCountOf('gent')).toBe(1)
  })

  it('never turns a read notification back to unread, however many messages follow', async () => {
    const conversationId = await open({ from: 'owner', to: 'gent', body: 'First' })
    const [first] = await rowsOf('gent', conversationId)
    await markRead({ key: 'gent', notificationId: first.id })
    const [read] = await rowsOf('gent', conversationId)

    await sendInto({ from: 'owner', conversationId })
    await sendInto({ from: 'owner', conversationId })

    const stored = await prisma.notification.findUniqueOrThrow({ where: { id: first.id } })
    expect(stored.read_at).toEqual(read.read_at)
    expect(await prisma.notification.count({ where: { membership_id: membershipIds.gent, read_at: null } })).toBe(1)
  })

  it('gives each person their own notification in a two-way conversation', async () => {
    const conversationId = await open({ from: 'owner', to: 'gent' })
    await sendInto({ from: 'gent', conversationId, body: 'Reply' })
    await sendInto({ from: 'owner', conversationId, body: 'Again' })

    expect(await rowsOf('owner', conversationId)).toHaveLength(1)
    expect(await rowsOf('gent', conversationId)).toHaveLength(1)
    expect((await rowsOf('owner', conversationId))[0].body).toBe('Reply')
    expect((await rowsOf('gent', conversationId))[0].body).toBe('Again')
  })
})

describe('concurrency', () => {
  it('keeps exactly one unread notification when many messages arrive at once', async () => {
    const conversationId = await open({ from: 'owner', to: 'gent' })
    await prisma.notification.deleteMany({})

    const responses = await Promise.all(Array.from({ length: 10 }, (_, index) => sendInto({ from: 'owner', conversationId, body: `Message ${index}` })))

    expect(responses.map((response) => response.status)).toEqual(Array(10).fill(201))
    const rows = await rowsOf('gent', conversationId)
    expect(rows).toHaveLength(1)
    expect(rows[0].read_at).toBeNull()
  })

  it('keeps one unread notification when the first messages of a new conversation arrive at once', async () => {
    const responses = await Promise.all(Array.from({ length: 6 }, (_, index) => startConversation({ from: 'owner', to: 'gent', body: `Start ${index}` })))

    expect(responses.map((response) => response.status).every((status) => status === 201)).toBe(true)
    expect(await prisma.notification.count({ where: { membership_id: membershipIds.gent, read_at: null } })).toBe(1)
  })

  it('never flips a read notification back and never holds two unread when a message races the read', async () => {
    for (let round = 0; round < RACE_ROUNDS; round += 1) {
      const conversationId = await open({ from: 'owner', to: 'gent', body: `Round ${round}` })
      const [first] = await rowsOf('gent', conversationId)

      const [sent, read] = await Promise.all([sendInto({ from: 'owner', conversationId, body: `Racing ${round}` }), markRead({ key: 'gent', notificationId: first.id })])

      expect(sent.status).toBe(201)
      expect(read.status).toBe(200)
      const rows = await rowsOf('gent', conversationId)
      const unread = rows.filter((row) => row.read_at === null)
      const original = rows.find((row) => row.id === first.id)
      // The read always sticks, and it is never the only trace of the new message: either it saw the text before the read, or a new unread row holds it
      expect(original?.read_at).not.toBeNull()
      expect(unread.length).toBeLessThanOrEqual(1)
      const texts = rows.map((row) => row.body)
      expect(texts.includes(`Racing ${round}`)).toBe(true)
      if (original?.body !== `Racing ${round}`) {
        expect(unread).toHaveLength(1)
        expect(unread[0].body).toBe(`Racing ${round}`)
      }
      await prisma.notification.deleteMany({ where: { membership_id: membershipIds.gent } })
    }
  })
})

describe('one transaction with the message', () => {
  it('stores no message when the notification step fails', async () => {
    const conversationId = await open({ from: 'owner', to: 'gent' })
    await prisma.notification.deleteMany({})
    vi.spyOn(NotificationEvents, 'inboxMessageSent').mockRejectedValueOnce(new Error('insert failed'))

    const response = await sendInto({ from: 'owner', conversationId, body: 'Lost' })

    expect(response.status).toBe(500)
    expect(await prisma.message.count({ where: { conversation_id: conversationId } })).toBe(1)
    expect(await prisma.notification.count()).toBe(0)
  })

  it('stores no conversation, message or notification when the first message’s notification fails', async () => {
    vi.spyOn(NotificationEvents, 'inboxMessageSent').mockRejectedValueOnce(new Error('insert failed'))

    const response = await startConversation({ from: 'owner', to: 'gent' })

    expect(response.status).toBe(500)
    expect(await prisma.conversation.count()).toBe(0)
    expect(await prisma.message.count()).toBe(0)
    expect(await prisma.notification.count()).toBe(0)
  })

  it('leaves no notification when the message itself fails to store', async () => {
    const conversationId = await open({ from: 'owner', to: 'gent' })
    await prisma.notification.deleteMany({})
    const transaction = prisma.$transaction.bind(prisma) as (run: (tx: Prisma.TransactionClient) => Promise<unknown>) => Promise<unknown>
    vi.spyOn(prisma, '$transaction').mockImplementationOnce(((run: (tx: Prisma.TransactionClient) => Promise<unknown>) =>
      transaction((tx) => run({ ...tx, message: { create: () => Promise.reject(new Error('message failed')) } } as unknown as Prisma.TransactionClient))) as never)

    const response = await sendInto({ from: 'owner', conversationId })

    expect(response.status).toBe(500)
    expect(await prisma.notification.count()).toBe(0)
  })
})

describe('organization isolation', () => {
  it('notifies a person only in the organization of the conversation', async () => {
    const conversationId = await open({ from: 'owner', to: 'admin' })

    expect(await listOf({ key: 'admin' })).toHaveLength(1)
    expect(await listOf({ key: 'admin', orgId: yllkaOrganizationId })).toEqual([])
    expect(await prisma.notification.count({ where: { membership_id: yllkaMembershipIds[(await prisma.membership.findUniqueOrThrow({ where: { id: membershipIds.admin } })).user_id] } })).toBe(0)
    expect((await prisma.notification.findFirstOrThrow({ where: { source_id: conversationId } })).organization_id).toBe(organizationId)
  })

  it('notifies a membership of another organization nothing even when the event names it as sender or conversation member', async () => {
    const conversationId = await open({ from: 'owner', to: 'gent' })
    await prisma.notification.deleteMany({})

    await prisma.$transaction((tx) => NotificationEvents.inboxMessageSent({ tx, organizationId: yllkaOrganizationId, conversationId, senderMembershipId: membershipIds.owner, body: 'Hi' }))

    expect(await prisma.notification.count()).toBe(0)
  })
})
