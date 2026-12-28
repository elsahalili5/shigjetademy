import type { Prisma } from '@generated/prisma/client.ts'
import type { ActivityAction, MemberRole, OrganizationType } from '@generated/prisma/enums.ts'
import { prisma } from '@lib/prisma.ts'
import { HttpError } from '@lib/httpError.ts'
import { DAY_MS } from '@lib/constants.ts'
import { ActivityService } from '@modules/activity/activity.service.ts'
import { restoreOrganizationAccess } from '@modules/payments/student-access.service.ts'
import type { CreateOrganizationInput, MessageOwnerInput, UpdateMemberInput, UpdateOrganizationProfileInput, UpdateOrganizationSectorInput, UpdateOrganizationStatusInput } from './organization.types.ts'
import { randomUUID } from 'node:crypto'
import { NEEDS_ATTENTION_DAYS } from '@shigjetademy/shared/organization'
import { OWNER_MESSAGES_LIST_LIMIT } from '@shigjetademy/shared/organization'
import type { MessageOwnerResult, SentOwnerMessage } from '@shigjetademy/shared/organization'
import { sendPlatformMessageEmail } from '@lib/mailer.ts'
import { createNotifications } from '@modules/notifications/create-notifications.ts'

// The form sends readable labels; the database stores enum values
const ORGANIZATION_TYPE_VALUES = {
  School: 'SCHOOL',
  Kindergarten: 'KINDERGARTEN',
  Academy: 'ACADEMY',
  'Training centre': 'TRAINING_CENTRE',
  'Independent lecturer': 'INDEPENDENT_LECTURER',
  Other: 'OTHER',
} as const satisfies Record<CreateOrganizationInput['type'], OrganizationType>

const STATS_WEEKS = 12
const HOUR_MS = 60 * 60 * 1000
const WEEK_MS = 7 * DAY_MS
const EXPIRING_SOON_MS = 48 * HOUR_MS
const OVERVIEW_ACTIVITY_LIMIT = 10

const emptyMemberCounts = (): Record<MemberRole, number> => ({ OWNER: 0, ADMIN: 0, LECTURER: 0, STUDENT: 0, GUARDIAN: 0 })

/** Monday 00:00 UTC of the week the date falls in */
const startOfWeek = (date: Date) => {
  const daysSinceMonday = (date.getUTCDay() + 6) % 7
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - daysSinceMonday))
}

const membersByRoleFrom = (groups: { role: MemberRole; _count: { _all: number } }[]) => {
  const counts = emptyMemberCounts()
  for (const group of groups) counts[group.role] = group._count._all
  return counts
}

/** One bucket per week from firstWeek to now, each counting the records whose created_at falls in it */
const weeklyBuckets = (records: { created_at: Date }[], firstWeek: Date) => {
  const weeks = Array.from({ length: STATS_WEEKS }, (_, index) => ({ week_start: new Date(firstWeek.getTime() + index * WEEK_MS), count: 0 }))
  for (const record of records) {
    const week = weeks[Math.floor((startOfWeek(record.created_at).getTime() - firstWeek.getTime()) / WEEK_MS)]
    if (week) week.count += 1
  }
  return weeks
}

type UpdateOrganizationStatusParams = {
  organizationId: string
  actorId: string
  data: UpdateOrganizationStatusInput
}

const STATUS_ACTIVITY = {
  ACTIVE: 'ORGANIZATION_REACTIVATED',
  SUSPENDED: 'ORGANIZATION_SUSPENDED',
} as const satisfies Record<UpdateOrganizationStatusInput['status'], ActivityAction>

type MembershipParams = {
  organizationId: string
  membershipId: string
}

type MemberChangeParams = MembershipParams & {
  actorId: string
}

type UpdateMemberParams = MemberChangeParams & {
  data: UpdateMemberInput
}

const memberSelect = {
  id: true,
  role: true,
  permissions: true,
  created_at: true,
  user: { select: { id: true, first_name: true, last_name: true, email: true, avatar_url: true } },
} satisfies Prisma.MembershipSelect

type MemberRecord = Prisma.MembershipGetPayload<{ select: typeof memberSelect }>

const toMember = ({ id, role, permissions, created_at, user }: MemberRecord) => ({ ...user, membership_id: id, role, permissions, joined_at: created_at })

/** Only an active School Admin in this organization can have their access changed or be removed */
const editableAdmin = ({ organizationId, membershipId }: MembershipParams) =>
  ({ id: membershipId, organization_id: organizationId, status: 'ACTIVE', role: 'ADMIN' }) as const

type RefuseMemberChangeParams = MembershipParams & {
  tx: Prisma.TransactionClient
}

/** Explains why a guarded member write changed nothing */
const refuseMemberChange = async ({ tx, organizationId, membershipId }: RefuseMemberChangeParams): Promise<never> => {
  const membership = await tx.membership.findFirst({ where: { id: membershipId, organization_id: organizationId, status: 'ACTIVE' }, select: { id: true } })
  if (!membership) {
    throw new HttpError(404, 'Member not found')
  }
  throw new HttpError(400, 'Only school admins can be changed here')
}

const profileSelect = {
  id: true,
  name: true,
  type: true,
  sector: true,
  country: true,
  currency: true,
  size: true,
  email: true,
  phone: true,
  website: true,
  status: true,
  created_at: true,
} as const

type UpdateSectorParams = {
  organizationId: string
  actorId: string
  data: UpdateOrganizationSectorInput
}

type UpdateProfileParams = {
  organizationId: string
  actorId: string
  data: UpdateOrganizationProfileInput
}

type CreateOrganizationParams = {
  userId: string
  data: CreateOrganizationInput
}

/** Shigjetademy's share of every payment less what refunds gave back, in total and this month, per currency */
const getCommission = async (monthStart: Date) => {
  const [total, thisMonth] = await Promise.all([
    prisma.ledgerEntry.groupBy({ by: ['currency'], _sum: { fee_minor: true } }),
    prisma.ledgerEntry.groupBy({ by: ['currency'], where: { created_at: { gte: monthStart } }, _sum: { fee_minor: true } }),
  ])
  const toAmounts = (rows: typeof total) => rows.map((row) => ({ currency: row.currency, fee_minor: row._sum.fee_minor ?? 0 })).sort((a, b) => a.currency.localeCompare(b.currency))
  return { total: toAmounts(total), this_month: toAmounts(thisMonth) }
}

/** How many of each list the Overview names; the counts cover all of them */
const ATTENTION_LIST_SIZE = 5

const failedMoneySelect = { id: true, amount_minor: true, currency: true, failure_reason: true, organization: { select: { name: true } } } as const

/** People stuck before their school exists, and payments and refunds that failed lately */
const getNeedsAttention = async (now: Date) => {
  const since = new Date(now.getTime() - NEEDS_ATTENTION_DAYS * DAY_MS)
  // Platform admins and the demo school's logins never set up a school of their own
  const unfinishedWhere = { status: 'ACTIVE', email_confirmed: true, is_demo: false, memberships: { none: {} }, user_roles: { none: {} } } as const
  const failedPaymentWhere = { status: 'FAILED', updated_at: { gte: since } } as const
  const failedRefundWhere = { status: 'FAILED', created_at: { gte: since } } as const
  const [unfinishedCount, unfinished, unconfirmed, failedPaymentCount, failedPayments, failedRefundCount, failedRefunds] = await Promise.all([
    prisma.user.count({ where: unfinishedWhere }),
    prisma.user.findMany({ where: unfinishedWhere, orderBy: { created_at: 'desc' }, take: ATTENTION_LIST_SIZE, select: { id: true, first_name: true, last_name: true, email: true, created_at: true } }),
    prisma.user.count({ where: { status: 'PENDING', email_confirmed: false } }),
    prisma.payment.count({ where: failedPaymentWhere }),
    prisma.payment.findMany({ where: failedPaymentWhere, orderBy: { updated_at: 'desc' }, take: ATTENTION_LIST_SIZE, select: { ...failedMoneySelect, updated_at: true } }),
    prisma.refund.count({ where: failedRefundWhere }),
    prisma.refund.findMany({ where: failedRefundWhere, orderBy: { created_at: 'desc' }, take: ATTENTION_LIST_SIZE, select: { ...failedMoneySelect, created_at: true } }),
  ])
  return {
    unfinished_setup: {
      count: unfinishedCount,
      people: unfinished.map((user) => ({ id: user.id, name: `${user.first_name} ${user.last_name}`, email: user.email, signed_up_at: user.created_at.toISOString() })),
    },
    unconfirmed_accounts: unconfirmed,
    failed_payments: {
      count: failedPaymentCount,
      items: failedPayments.map((payment) => ({ id: payment.id, organization_name: payment.organization.name, amount_minor: payment.amount_minor, currency: payment.currency, reason: payment.failure_reason, at: payment.updated_at.toISOString() })),
    },
    failed_refunds: {
      count: failedRefundCount,
      items: failedRefunds.map((refund) => ({ id: refund.id, organization_name: refund.organization.name, amount_minor: refund.amount_minor, currency: refund.currency, reason: refund.failure_reason, at: refund.created_at.toISOString() })),
    },
  }
}

type MessageOwnerParams = {
  organizationId: string
  actorId: string
  data: MessageOwnerInput
}

/** The bell shows the start of the message on one line; the email carries all of it */
const MESSAGE_EXCERPT_LENGTH = 140

const appUrl = () => (process.env.APP_URL ?? 'http://localhost:5173').replace(/\/$/, '')

export const OrganizationService = {
  /**
   * The platform admin writes to a school's owner: by email, so it reaches them even when they aren't signed in, and in their bell.
   * The email goes first, so a failed send leaves nothing half done.
   */
  messageOwner: async ({ organizationId, actorId, data }: MessageOwnerParams): Promise<MessageOwnerResult> => {
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { name: true, memberships: { where: { role: 'OWNER', status: 'ACTIVE' }, take: 1, select: { id: true, user: { select: { id: true, first_name: true, last_name: true, email: true, locale: true } } } } },
    })
    if (!organization) throw new HttpError(404, 'Organization not found')
    const owner = organization.memberships[0]
    if (!owner) throw new HttpError(409, 'This organization has no owner to write to.')
    const admin = await prisma.user.findUniqueOrThrow({ where: { id: actorId }, select: { email: true } })
    try {
      await sendPlatformMessageEmail({
        to: owner.user.email,
        locale: owner.user.locale,
        firstName: owner.user.first_name,
        organizationName: organization.name,
        subject: data.subject,
        message: data.message,
        replyTo: admin.email,
        link: `${appUrl()}/dashboard`,
      })
    } catch (error) {
      console.error('Failed to email a platform message', { organizationId, error })
      throw new HttpError(502, 'We couldn’t send the email. Try again in a moment.')
    }
    const text = data.message.replace(/\s+/g, ' ')
    await prisma.$transaction(async (tx) => {
      await createNotifications({
        tx,
        notifications: [
          {
            membershipId: owner.id,
            organizationId,
            type: 'PLATFORM_MESSAGE',
            title: `Message from Shigjetademy: ${data.subject}`,
            body: text.length > MESSAGE_EXCERPT_LENGTH ? `${text.slice(0, MESSAGE_EXCERPT_LENGTH - 1).trimEnd()}…` : text,
            link: '/dashboard',
            sourceId: randomUUID(),
          },
        ],
      })
      await tx.activityLog.create({ data: { actor_id: actorId, action: 'OWNER_MESSAGED', organization_id: organizationId, target_user_id: owner.user.id, subject_name: data.subject } })
    })
    return { sent_to: { name: `${owner.user.first_name} ${owner.user.last_name}`, email: owner.user.email } }
  },

  // The creator becomes the owner in the same transaction, so an organization never exists without one
  createOrganization: async ({ userId, data }: CreateOrganizationParams) =>
    prisma.organization.create({
      data: {
        name: data.name,
        type: ORGANIZATION_TYPE_VALUES[data.type],
        country: data.country,
        currency: data.currency,
        size: data.size ?? null,
        sector: data.sector ?? 'PRIVATE',
        memberships: { create: { user_id: userId, role: 'OWNER' } },
      },
      select: { id: true, name: true, type: true, sector: true, country: true, currency: true, status: true, created_at: true },
    }),

  /** The messages platform admins sent to school owners, newest first */
  listOwnerMessages: async (): Promise<SentOwnerMessage[]> => {
    const entries = await prisma.activityLog.findMany({
      where: { action: 'OWNER_MESSAGED' },
      orderBy: { created_at: 'desc' },
      take: OWNER_MESSAGES_LIST_LIMIT,
      select: {
        id: true,
        subject_name: true,
        created_at: true,
        organization: { select: { id: true, name: true } },
        target_user: { select: { first_name: true, last_name: true, email: true } },
        actor: { select: { first_name: true, last_name: true } },
      },
    })
    return entries.map((entry) => ({
      id: entry.id,
      subject: entry.subject_name ?? '',
      sent_at: entry.created_at.toISOString(),
      organization: entry.organization,
      owner: entry.target_user ? { name: `${entry.target_user.first_name} ${entry.target_user.last_name}`, email: entry.target_user.email } : null,
      sent_by: entry.actor ? `${entry.actor.first_name} ${entry.actor.last_name}` : null,
    }))
  },

  // Platform admin: every client with its owner and how many active members it has per role
  listOrganizations: async () => {
    const [organizations, memberGroups] = await Promise.all([
      prisma.organization.findMany({
        orderBy: { created_at: 'desc' },
        select: {
          id: true,
          name: true,
          type: true,
          sector: true,
          country: true,
          status: true,
          created_at: true,
          memberships: {
            where: { role: 'OWNER', status: 'ACTIVE' },
            take: 1,
            select: { user: { select: { id: true, first_name: true, last_name: true, email: true } } },
          },
        },
      }),
      prisma.membership.groupBy({ by: ['organization_id', 'role'], where: { status: 'ACTIVE' }, _count: { _all: true } }),
    ])

    const countsByOrganization = new Map<string, Record<MemberRole, number>>()
    for (const group of memberGroups) {
      const counts = countsByOrganization.get(group.organization_id) ?? emptyMemberCounts()
      counts[group.role] = group._count._all
      countsByOrganization.set(group.organization_id, counts)
    }

    return organizations.map(({ memberships, ...organization }) => ({
      ...organization,
      owner: memberships[0]?.user ?? null,
      member_counts: countsByOrganization.get(organization.id) ?? emptyMemberCounts(),
    }))
  },

  // Platform admin: the numbers on the Statistics page
  getPlatformStats: async (now = new Date()) => {
    const firstWeek = new Date(startOfWeek(now).getTime() - (STATS_WEEKS - 1) * WEEK_MS)
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))

    const [statusGroups, newThisMonth, usersTotal, roleGroups, recentOrganizations, typeGroups] = await Promise.all([
      prisma.organization.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.organization.count({ where: { created_at: { gte: monthStart } } }),
      prisma.user.count(),
      prisma.membership.groupBy({ by: ['role'], where: { status: 'ACTIVE' }, _count: { _all: true } }),
      prisma.organization.findMany({ where: { created_at: { gte: firstWeek } }, select: { created_at: true } }),
      prisma.organization.groupBy({ by: ['type'], _count: { _all: true }, orderBy: { _count: { type: 'desc' } } }),
    ])

    const countForStatus = (status: 'ACTIVE' | 'SUSPENDED') => statusGroups.find((group) => group.status === status)?._count._all ?? 0
    const [commission, needsAttention] = await Promise.all([getCommission(monthStart), getNeedsAttention(now)])

    return {
      organizations: {
        total: statusGroups.reduce((sum, group) => sum + group._count._all, 0),
        active: countForStatus('ACTIVE'),
        suspended: countForStatus('SUSPENDED'),
      },
      new_organizations_this_month: newThisMonth,
      users_total: usersTotal,
      members_by_role: membersByRoleFrom(roleGroups),
      organizations_per_week: weeklyBuckets(recentOrganizations, firstWeek),
      organizations_by_type: typeGroups.map((group) => ({ type: group.type, count: group._count._all })),
      commission,
      needs_attention: needsAttention,
    }
  },

  getOrganization: async (organizationId: string) => {
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: {
        id: true,
        name: true,
        type: true,
        sector: true,
        country: true,
        currency: true,
        size: true,
        status: true,
        created_at: true,
        memberships: {
          where: { status: 'ACTIVE' },
          orderBy: { created_at: 'asc' },
          select: { id: true, role: true, created_at: true, user: { select: { id: true, first_name: true, last_name: true, email: true, avatar_url: true } } },
        },
        invitations: {
          where: { status: 'PENDING' },
          orderBy: { created_at: 'desc' },
          select: { id: true, email: true, role: true, created_at: true, expires_at: true },
        },
      },
    })
    if (!organization) {
      throw new HttpError(404, 'Client not found')
    }

    const { memberships, invitations, ...profile } = organization
    const memberCounts = emptyMemberCounts()
    for (const membership of memberships) memberCounts[membership.role] += 1

    return {
      ...profile,
      member_counts: memberCounts,
      members: memberships.map(({ id, role, created_at, user }) => ({ ...user, membership_id: id, role, joined_at: created_at })),
      pending_invitations: invitations,
    }
  },

  // One guarded write, so an owner deactivating at the same moment can't be overwritten; only a real change is logged
  // A public school is never suspended: its fees may be paid by a municipality, so its access stays open whatever its payment status
  updateOrganizationStatus: ({ organizationId, actorId, data }: UpdateOrganizationStatusParams) =>
    prisma.$transaction(async (tx) => {
      const { count } = await tx.organization.updateMany({
        where: { id: organizationId, status: { notIn: ['DEACTIVATED', data.status] }, ...(data.status === 'SUSPENDED' ? { sector: 'PRIVATE' } : {}) },
        data: { status: data.status },
      })
      if (count > 0) {
        await tx.activityLog.create({ data: { actor_id: actorId, action: STATUS_ACTIVITY[data.status], organization_id: organizationId } })
        return { id: organizationId, status: data.status }
      }

      const current = await tx.organization.findUnique({ where: { id: organizationId }, select: { status: true, sector: true } })
      if (!current) {
        throw new HttpError(404, 'Client not found')
      }
      if (data.status === 'SUSPENDED' && current.sector === 'PUBLIC') {
        throw new HttpError(409, 'Public schools can’t be suspended. Their access stays open whatever their payment status.')
      }
      if (current.status === 'DEACTIVATED') {
        throw new HttpError(409, 'The owner deactivated this organization')
      }
      return { id: organizationId, status: data.status }
    }),

  getProfile: async (organizationId: string) => {
    const profile = await prisma.organization.findUnique({ where: { id: organizationId }, select: profileSelect })
    if (!profile) {
      throw new HttpError(404, 'Organization not found')
    }
    return profile
  },

  updateProfile: ({ organizationId, actorId, data }: UpdateProfileParams) =>
    prisma.$transaction(async (tx) => {
      const profile = await tx.organization.update({
        where: { id: organizationId },
        data: {
          name: data.name,
          type: ORGANIZATION_TYPE_VALUES[data.type],
          country: data.country,
          currency: data.currency,
          size: data.size ?? null,
          email: data.email || null,
          phone: data.phone || null,
          website: data.website || null,
        },
        select: profileSelect,
      })
      await tx.activityLog.create({ data: { actor_id: actorId, action: 'ORGANIZATION_PROFILE_UPDATED', organization_id: organizationId } })
      return profile
    }),

  // Only the platform admin moves a client between public and private, since a public school can't be suspended over payments. Only a real change is logged.
  updateOrganizationSector: ({ organizationId, actorId, data }: UpdateSectorParams) =>
    prisma.$transaction(async (tx) => {
      const { count } = await tx.organization.updateMany({ where: { id: organizationId, sector: { not: data.sector } }, data: { sector: data.sector } })
      if (count === 0) {
        const current = await tx.organization.findUnique({ where: { id: organizationId }, select: { id: true } })
        if (!current) throw new HttpError(404, 'Client not found')
        return { id: organizationId, sector: data.sector }
      }
      await tx.activityLog.create({ data: { actor_id: actorId, action: 'ORGANIZATION_SECTOR_CHANGED', organization_id: organizationId, subject_name: data.sector === 'PUBLIC' ? 'Public' : 'Private' } })
      // Becoming public lifts every payment suspension in the organization at once
      if (data.sector === 'PUBLIC') await restoreOrganizationAccess({ db: tx, organizationId, actorId })
      return { id: organizationId, sector: data.sector }
    }),

  // The owner's Members page: active members, owner first, then by when they joined
  listMembers: async (organizationId: string) => {
    const memberships = await prisma.membership.findMany({
      where: { organization_id: organizationId, status: 'ACTIVE' },
      orderBy: [{ role: 'asc' }, { created_at: 'asc' }],
      select: memberSelect,
    })
    return memberships.map(toMember)
  },

  getOverview: async (organizationId: string) => {
    const now = new Date()
    const firstWeek = new Date(startOfWeek(now).getTime() - (STATS_WEEKS - 1) * WEEK_MS)
    const openInvitation = { organization_id: organizationId, status: 'PENDING', expires_at: { gt: now } } as const
    const [members, admins, pendingInvitations, adminInvitations, activity, roleGroups, recentMembers] = await Promise.all([
      prisma.membership.count({ where: { organization_id: organizationId, status: 'ACTIVE' } }),
      prisma.membership.count({ where: { organization_id: organizationId, status: 'ACTIVE', role: 'ADMIN' } }),
      prisma.invitation.count({ where: openInvitation }),
      prisma.invitation.findMany({
        where: { ...openInvitation, role: 'ADMIN' },
        orderBy: { expires_at: 'asc' },
        select: { id: true, email: true, expires_at: true },
      }),
      ActivityService.listOrganizationActivity({ organizationId, limit: OVERVIEW_ACTIVITY_LIMIT }),
      prisma.membership.groupBy({ by: ['role'], where: { organization_id: organizationId, status: 'ACTIVE' }, _count: { _all: true } }),
      prisma.membership.findMany({ where: { organization_id: organizationId, status: 'ACTIVE', created_at: { gte: firstWeek } }, select: { created_at: true } }),
    ])

    return {
      counts: { members, admins, pending_invitations: pendingInvitations },
      pending_invitations: adminInvitations.map((invitation) => ({
        ...invitation,
        is_expiring_soon: invitation.expires_at.getTime() - now.getTime() <= EXPIRING_SOON_MS,
      })),
      activity,
      members_by_role: membersByRoleFrom(roleGroups),
      members_per_week: weeklyBuckets(recentMembers, firstWeek),
    }
  },

  listPendingInvitations: (organizationId: string) =>
    prisma.invitation.findMany({
      // Student invitations live on the Students page
      where: { organization_id: organizationId, status: 'PENDING', expires_at: { gt: new Date() }, student_id: null, lecturer_id: null, guardian_id: null },
      orderBy: { created_at: 'desc' },
      select: { id: true, email: true, role: true, permissions: true, created_at: true, expires_at: true },
    }),

  // Guarded writes, so a removal at the same moment can't be overwritten or logged twice
  updateMember: ({ organizationId, membershipId, actorId, data }: UpdateMemberParams) =>
    prisma.$transaction(async (tx) => {
      const { count } = await tx.membership.updateMany({ where: editableAdmin({ organizationId, membershipId }), data: { permissions: data.permissions } })
      if (count === 0) {
        return refuseMemberChange({ tx, organizationId, membershipId })
      }
      const membership = await tx.membership.findUniqueOrThrow({ where: { id: membershipId }, select: { user_id: true } })
      await tx.activityLog.create({ data: { actor_id: actorId, action: 'MEMBER_UPDATED', organization_id: organizationId, target_user_id: membership.user_id } })
      return toMember(await tx.membership.findUniqueOrThrow({ where: { id: membershipId }, select: memberSelect }))
    }),

  // Removing keeps the membership row as REMOVED, so history (and the activity log) still points at it
  removeMember: ({ organizationId, membershipId, actorId }: MemberChangeParams) =>
    prisma.$transaction(async (tx) => {
      const { count } = await tx.membership.updateMany({ where: editableAdmin({ organizationId, membershipId }), data: { status: 'REMOVED' } })
      if (count === 0) {
        return refuseMemberChange({ tx, organizationId, membershipId })
      }
      const membership = await tx.membership.findUniqueOrThrow({ where: { id: membershipId }, select: { user_id: true } })
      await tx.activityLog.create({ data: { actor_id: actorId, action: 'MEMBER_REMOVED', organization_id: organizationId, target_user_id: membership.user_id } })
    }),
}
