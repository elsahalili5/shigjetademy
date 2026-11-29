import type { z } from 'zod'
import type { platformNotificationParamSchema } from './platform-notifications.schema.ts'

export type PlatformNotificationParam = z.infer<typeof platformNotificationParamSchema>

/** Whose notifications are asked for: a platform admin's own */
export type PlatformNotificationScope = {
  userId: string
}

export type PlatformNotificationItemScope = PlatformNotificationScope & {
  notificationId: string
}
