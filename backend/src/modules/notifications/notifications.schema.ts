import { z } from 'zod'

export const notificationParamSchema = z.object({
  organizationId: z.uuid('Invalid organization id'),
  notificationId: z.uuid('Invalid notification id'),
})
