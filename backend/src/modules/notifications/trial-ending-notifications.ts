// Tells platform admins about organizations whose trial ends within a week.
import { prisma } from '@lib/prisma.ts'
import { DAY_MS } from '@lib/constants.ts'
import { createPlatformNotifications } from './create-platform-notifications.ts'
import { notificationMessages } from './notification-messages.ts'
import { findPlatformAdminRecipients } from './notification-recipients.ts'
import { getClientLink } from './utils/get-notification-link.ts'
import { getTrialEndingSourceId } from './utils/get-trial-ending-source-id.ts'

const TRIAL_ENDING_WINDOW_MS = 7 * DAY_MS

type NotifyTrialEndingParams = {
  now: Date
}

/** Notifies once per organization and trial end date: the id derives from both, and the unique index drops a repeat, so overlapping runs and later days add nothing. An extended trial has a new end date and can notify again. */
export const notifyTrialEndingOrganizations = async ({ now }: NotifyTrialEndingParams): Promise<void> => {
  const trialEndsAt = { gt: now, lte: new Date(now.getTime() + TRIAL_ENDING_WINDOW_MS) }
  const candidates = await prisma.organization.findMany({ where: { status: 'ACTIVE', trial_ends_at: trialEndsAt }, select: { id: true } })
  for (const candidate of candidates) {
    try {
      await prisma.$transaction(async (tx) => {
        // Read again inside the transaction: an extension since the list above decides what is sent
        const organization = await tx.organization.findFirst({ where: { id: candidate.id, status: 'ACTIVE', trial_ends_at: trialEndsAt }, select: { id: true, name: true, trial_ends_at: true } })
        if (!organization?.trial_ends_at) return
        const userIds = await findPlatformAdminRecipients({ db: tx })
        const message = notificationMessages.organizationTrialEnding({ name: organization.name, trialEndsAt: organization.trial_ends_at })
        const sourceId = getTrialEndingSourceId({ organizationId: organization.id, trialEndsAt: organization.trial_ends_at })
        await createPlatformNotifications({
          tx,
          notifications: userIds.map((userId) => ({ ...message, userId, type: 'ORGANIZATION_TRIAL_ENDING', link: getClientLink(organization.id), sourceId })),
        })
      })
    } catch (error) {
      console.error(`Failed to notify the trial ending of organization ${candidate.id}`, error)
    }
  }
}
