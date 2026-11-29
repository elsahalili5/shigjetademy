// Who an event notifies, resolved with a few set-based queries in the event's own transaction. Only active memberships of the event's organization are ever returned.
import type { MemberRole, Permission } from '@shigjetademy/shared/auth'
import { getOrganizationToday } from '@lib/current-period.ts'
import type { Prisma } from '@generated/prisma/client.ts'
import { audienceMembershipWhere } from '@modules/announcements/announcement-audience.ts'
import type { StoredAudience } from '@modules/announcements/announcements.types.ts'
import { activeEnrolments } from '@modules/groups/group-selects.ts'
import { getNotifiedLecturerIds } from './utils/get-notified-lecturer-ids.ts'
import { ROLES } from '@lib/roles.ts'

export type Recipient = {
  membershipId: string
  role: MemberRole
}

type FindGroupRecipientsParams = {
  db: Prisma.TransactionClient
  organizationId: string
  groupId: string
  /** The admin permission the event's route asks for; the owner always has it */
  permission: Permission
  actorMembershipId: string
}

/** The group's enrolled students, their guardians, the lecturers who teach it today or will, and the owner and admins with the permission; never the actor */
export const findGroupRecipients = async ({ db, organizationId, groupId, permission, actorMembershipId }: FindGroupRecipientsParams): Promise<Recipient[]> => {
  const today = await getOrganizationToday({ db, organizationId })
  const [assignments, substitutions] = await Promise.all([
    db.groupLecturerAssignment.findMany({ where: { group_id: groupId, lecturer: { organization_id: organizationId } }, select: { lecturer_id: true, start_date: true, end_date: true } }),
    db.groupSubstitution.findMany({ where: { group_id: groupId, cancelled_at: null, lecturer: { organization_id: organizationId } }, select: { lecturer_id: true, end_date: true, cancelled_at: true } }),
  ])
  const lecturerIds = getNotifiedLecturerIds({ assignments, substitutions, today })
  const enrolledStudent = { organization_id: organizationId, status: 'ACTIVE', group_enrolments: { some: { group_id: groupId, ...activeEnrolments } } } as const satisfies Prisma.StudentWhereInput
  const memberships = await db.membership.findMany({
    where: {
      organization_id: organizationId,
      status: 'ACTIVE',
      id: { not: actorMembershipId },
      OR: [
        { role: 'OWNER' },
        { role: 'ADMIN', permissions: { has: permission } },
        { user: { lecturer_records: { some: { organization_id: organizationId, status: 'ACTIVE', id: { in: lecturerIds } } } } },
        { user: { student_records: { some: enrolledStudent } } },
        { user: { guardian_records: { some: { organization_id: organizationId, students: { some: { student: enrolledStudent } } } } } },
      ],
    },
    select: { id: true, role: true },
  })
  return memberships.map((membership) => ({ membershipId: membership.id, role: membership.role }))
}

type FindStudentRecipientsParams = {
  db: Prisma.TransactionClient
  organizationId: string
  studentIds: string[]
  actorMembershipId: string
}

export type StudentRecipients = {
  studentId: string
  firstName: string
  recipients: Recipient[]
}

const membershipSelect = (organizationId: string) => ({ where: { organization_id: organizationId, status: 'ACTIVE' }, select: { id: true, role: true } }) as const

/** Each active student's own membership and their guardians' (linked in the same organization), never the actor */
export const findStudentRecipients = async ({ db, organizationId, studentIds, actorMembershipId }: FindStudentRecipientsParams): Promise<StudentRecipients[]> => {
  const students = await db.student.findMany({
    where: { id: { in: studentIds }, organization_id: organizationId, status: 'ACTIVE' },
    select: {
      id: true,
      first_name: true,
      user: { select: { memberships: membershipSelect(organizationId) } },
      guardians: { where: { guardian: { organization_id: organizationId } }, select: { guardian: { select: { user: { select: { memberships: membershipSelect(organizationId) } } } } } },
    },
  })
  return students.map((student) => {
    const memberships = [...(student.user?.memberships ?? []), ...student.guardians.flatMap((link) => link.guardian.user?.memberships ?? [])]
    const recipients = new Map(memberships.filter((membership) => membership.id !== actorMembershipId).map((membership) => [membership.id, { membershipId: membership.id, role: membership.role }]))
    return { studentId: student.id, firstName: student.first_name, recipients: [...recipients.values()] }
  })
}

type FindAnnouncementRecipientsParams = {
  db: Prisma.TransactionClient
  organizationId: string
  audience: StoredAudience
  authorMembershipId: string
}

/** The announcement's audience as the announcements read them: active members of the organization with an active login, never the author */
export const findAnnouncementRecipients = async ({ db, organizationId, audience, authorMembershipId }: FindAnnouncementRecipientsParams): Promise<Recipient[]> => {
  const where = await audienceMembershipWhere({ db, organizationId, audience, authorMembershipId })
  const memberships = await db.membership.findMany({ where, select: { id: true, role: true } })
  return memberships.map((membership) => ({ membershipId: membership.id, role: membership.role }))
}

type FindConversationRecipientsParams = {
  db: Prisma.TransactionClient
  organizationId: string
  conversationId: string
  senderMembershipId: string
}

/** The conversation's other side: an active member of its organization with an active login, never the sender */
export const findConversationRecipients = async ({ db, organizationId, conversationId, senderMembershipId }: FindConversationRecipientsParams): Promise<Recipient[]> => {
  const memberships = await db.membership.findMany({
    where: {
      organization_id: organizationId,
      status: 'ACTIVE',
      user: { status: 'ACTIVE' },
      id: { not: senderMembershipId },
      conversations: { some: { conversation_id: conversationId, conversation: { organization_id: organizationId } } },
    },
    select: { id: true, role: true },
  })
  return memberships.map((membership) => ({ membershipId: membership.id, role: membership.role }))
}

type FindPlatformAdminRecipientsParams = {
  db: Prisma.TransactionClient
  /** The user who caused the event; never notified. Left out for events no one caused, like a trial ending. */
  actorUserId?: string
}

/** Every active platform admin; never the actor */
export const findPlatformAdminRecipients = async ({ db, actorUserId }: FindPlatformAdminRecipientsParams): Promise<string[]> => {
  const users = await db.user.findMany({
    where: { status: 'ACTIVE', user_roles: { some: { role: { name: ROLES.PLATFORM_ADMIN } } }, ...(actorUserId ? { id: { not: actorUserId } } : {}) },
    select: { id: true },
  })
  return users.map((user) => user.id)
}
