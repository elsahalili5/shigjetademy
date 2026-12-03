// What happens to the bell when assignments, tests, announcements and inbox messages change. Each runs in the event's own transaction, so a failed event notifies nobody.
import type { Prisma } from '@generated/prisma/client.ts'
import type { NewNotification } from './create-notifications.ts'
import type { StoredAudience } from '@modules/announcements/announcements.types.ts'
import { createNotifications } from './create-notifications.ts'
import { upsertUnreadNotifications } from './upsert-unread-notifications.ts'
import { notificationMessages } from './notification-messages.ts'
import { findAnnouncementRecipients, findConversationRecipients, findGroupRecipients, findStudentRecipients } from './notification-recipients.ts'
import { getAnnouncementLink, getAssignmentSetLink, getInboxLink, getInvoiceLink, getStudentItemLink, getTestSetLink } from './utils/get-notification-link.ts'

type EventScope = {
  tx: Prisma.TransactionClient
  organizationId: string
  /** The membership that caused the event; never notified */
  actorMembershipId: string
}

type SetItem = {
  id: string
  title: string
  groupId: string
  groupName: string
}

type NotifyAssignmentSetParams = EventScope & {
  assignment: SetItem
}

type NotifyTestSetParams = EventScope & {
  test: SetItem
}

type NotifyAssignmentMarkedParams = EventScope & {
  handIn: { id: string; studentId: string }
  assignmentTitle: string
}

type NotifyTestResultsParams = EventScope & {
  testTitle: string
  results: { id: string; studentId: string }[]
}

type NotifyAnnouncementParams = {
  tx: Prisma.TransactionClient
  announcement: {
    id: string
    organization_id: string
    author_membership_id: string
    title: string
    body: string
  } & StoredAudience
}

type NotifyInvoiceIssuedParams = {
  tx: Prisma.TransactionClient
  organizationId: string
  invoices: { id: string; studentId: string; description: string; amountMinor: number; currency: string; dueDate: string }[]
}

type NotifyInboxMessageParams = {
  tx: Prisma.TransactionClient
  organizationId: string
  conversationId: string
  senderMembershipId: string
  body: string
}

export const NotificationEvents = {
  // The student and their linked parents, once per invoice: the invoice id is the source, so issuing again notifies nobody twice. Nobody is the actor, so everyone is told.
  invoiceIssued: async ({ tx, organizationId, invoices }: NotifyInvoiceIssuedParams) => {
    const students = await findStudentRecipients({ db: tx, organizationId, studentIds: [...new Set(invoices.map((invoice) => invoice.studentId))], actorMembershipId: '' })
    const studentOf = new Map(students.map((student) => [student.studentId, student]))
    const notifications = invoices.flatMap((invoice): NewNotification[] => {
      const student = studentOf.get(invoice.studentId)
      if (!student) return []
      const message = notificationMessages.invoiceIssued({ studentName: student.firstName, description: invoice.description, amountMinor: invoice.amountMinor, currency: invoice.currency, dueDate: invoice.dueDate })
      return student.recipients.map((recipient) => ({ ...message, membershipId: recipient.membershipId, organizationId, type: 'INVOICE_ISSUED', link: getInvoiceLink({ role: recipient.role, studentId: invoice.studentId }), sourceId: invoice.id }))
    })
    await createNotifications({ tx, notifications })
  },

  // One unread notification per recipient and conversation: a message while it is unread refreshes it instead of adding another
  inboxMessageSent: async ({ tx, organizationId, conversationId, senderMembershipId, body }: NotifyInboxMessageParams) => {
    const [recipients, sender] = await Promise.all([
      findConversationRecipients({ db: tx, organizationId, conversationId, senderMembershipId }),
      tx.membership.findUniqueOrThrow({ where: { id: senderMembershipId }, select: { user: { select: { first_name: true, last_name: true } } } }),
    ])
    const message = notificationMessages.inboxMessage({ senderName: `${sender.user.first_name} ${sender.user.last_name}`, body })
    await upsertUnreadNotifications({
      tx,
      notifications: recipients.map((recipient) => ({ ...message, membershipId: recipient.membershipId, organizationId, type: 'INBOX_MESSAGE', link: getInboxLink(conversationId), sourceId: conversationId })),
    })
  },

  // Whoever it was just published to, once: the caller stamps notified_at in the same transaction, and the unique index backs that up
  announcementPublished: async ({ tx, announcement }: NotifyAnnouncementParams) => {
    const recipients = await findAnnouncementRecipients({ db: tx, organizationId: announcement.organization_id, audience: announcement, authorMembershipId: announcement.author_membership_id })
    const message = notificationMessages.announcement({ title: announcement.title, body: announcement.body })
    await createNotifications({
      tx,
      notifications: recipients.map((recipient) => ({ ...message, membershipId: recipient.membershipId, organizationId: announcement.organization_id, type: 'ANNOUNCEMENT', link: getAnnouncementLink(), sourceId: announcement.id })),
    })
  },

  assignmentSet: async ({ tx, organizationId, actorMembershipId, assignment }: NotifyAssignmentSetParams) => {
    const recipients = await findGroupRecipients({ db: tx, organizationId, groupId: assignment.groupId, permission: 'MANAGE_GRADES', actorMembershipId })
    const message = notificationMessages.assignmentSet({ groupName: assignment.groupName, title: assignment.title })
    await createNotifications({
      tx,
      notifications: recipients.map((recipient) => ({ ...message, membershipId: recipient.membershipId, organizationId, type: 'ASSIGNMENT', link: getAssignmentSetLink({ role: recipient.role, itemId: assignment.id }), sourceId: assignment.id })),
    })
  },

  testSet: async ({ tx, organizationId, actorMembershipId, test }: NotifyTestSetParams) => {
    const recipients = await findGroupRecipients({ db: tx, organizationId, groupId: test.groupId, permission: 'MANAGE_TESTS', actorMembershipId })
    const message = notificationMessages.testSet({ groupName: test.groupName, title: test.title })
    await createNotifications({
      tx,
      notifications: recipients.map((recipient) => ({ ...message, membershipId: recipient.membershipId, organizationId, type: 'TEST', link: getTestSetLink({ role: recipient.role, itemId: test.id }), sourceId: test.id })),
    })
  },

  // Marking again repeats the same hand-in id, so the unique index keeps it to one
  assignmentMarked: async ({ tx, organizationId, actorMembershipId, handIn, assignmentTitle }: NotifyAssignmentMarkedParams) => {
    const [student] = await findStudentRecipients({ db: tx, organizationId, studentIds: [handIn.studentId], actorMembershipId })
    if (!student) return
    const message = notificationMessages.assignmentMarked({ studentName: student.firstName, title: assignmentTitle })
    await createNotifications({
      tx,
      notifications: student.recipients.map((recipient) => ({
        ...message,
        membershipId: recipient.membershipId,
        organizationId,
        type: 'ASSIGNMENT_MARKED',
        link: getStudentItemLink({ role: recipient.role, studentId: student.studentId, listPage: 'ASSIGNMENTS' }),
        sourceId: handIn.id,
      })),
    })
  },

  // A saved result keeps its row id, so saving the sheet again repeats the same source ids and notifies nobody twice
  testResultsRecorded: async ({ tx, organizationId, actorMembershipId, testTitle, results }: NotifyTestResultsParams) => {
    const students = await findStudentRecipients({ db: tx, organizationId, studentIds: results.map((result) => result.studentId), actorMembershipId })
    const resultIdOf = new Map(results.map((result) => [result.studentId, result.id]))
    const notifications = students.flatMap((student): NewNotification[] => {
      const sourceId = resultIdOf.get(student.studentId)
      if (!sourceId) return []
      const message = notificationMessages.testResult({ studentName: student.firstName, title: testTitle })
      return student.recipients.map((recipient) => ({
        ...message,
        membershipId: recipient.membershipId,
        organizationId,
        type: 'TEST_RESULT',
        link: getStudentItemLink({ role: recipient.role, studentId: student.studentId, listPage: 'TESTS' }),
        sourceId,
      }))
    })
    await createNotifications({ tx, notifications })
  },
}
