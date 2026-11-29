import { z } from 'zod'

export const platformNotificationParamSchema = z.object({
  notificationId: z.uuid('Invalid notification id'),
})
