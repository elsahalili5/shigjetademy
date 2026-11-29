// What happens to platform admins' bell when a school registers or changes status. Each runs in the caller's transaction, so a failed event rolls the change back too.
import type { Prisma } from '@generated/prisma/client.ts'
import type { OrganizationStatus } from '@generated/prisma/enums.ts'
import { createPlatformNotifications } from './create-platform-notifications.ts'
import { notificationMessages } from './notification-messages.ts'
import { findPlatformAdminRecipients } from './notification-recipients.ts'
import { getClientLink } from './utils/get-notification-link.ts'

type NotifyOrganizationRegisteredParams = {
  tx: Prisma.TransactionClient
  actorUserId: string
  organization: { id: string; name: string; type: string; country: string }
}

type NotifyOrganizationStatusChangedParams = {
  tx: Prisma.TransactionClient
  actorUserId: string
  organization: { id: string; name: string }
  status: OrganizationStatus
  /** Identifies this one change (its activity log row): a school changes status many times, so its own id would notify once only */
  changeId: string
}

export const PlatformNotificationEvents = {
  organizationRegistered: async ({ tx, actorUserId, organization }: NotifyOrganizationRegisteredParams) => {
    const userIds = await findPlatformAdminRecipients({ db: tx, actorUserId })
    const message = notificationMessages.organizationRegistered(organization)
    await createPlatformNotifications({
      tx,
      notifications: userIds.map((userId) => ({ ...message, userId, type: 'ORGANIZATION_REGISTERED', link: getClientLink(organization.id), sourceId: organization.id })),
    })
  },

  organizationStatusChanged: async ({ tx, actorUserId, organization, status, changeId }: NotifyOrganizationStatusChangedParams) => {
    const userIds = await findPlatformAdminRecipients({ db: tx, actorUserId })
    const message = notificationMessages.organizationStatusChanged({ name: organization.name, status })
    await createPlatformNotifications({
      tx,
      notifications: userIds.map((userId) => ({ ...message, userId, type: 'ORGANIZATION_STATUS_CHANGED', link: getClientLink(organization.id), sourceId: changeId })),
    })
  },
}
