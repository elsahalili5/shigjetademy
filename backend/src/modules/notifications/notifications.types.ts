import type { z } from 'zod'
import type { notificationParamSchema } from './notifications.schema.ts'

export type NotificationParam = z.infer<typeof notificationParamSchema>

/** Whose notifications are asked for: a member's own, in the organization of the path */
export type NotificationScope = {
  organizationId: string
  membershipId: string
}

export type NotificationItemScope = NotificationScope & {
  notificationId: string
}
