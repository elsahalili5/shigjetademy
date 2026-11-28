import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { NotificationItem } from '@shigjetademy/shared/notifications'
import { notificationsApi } from '../api/notifications-api'
import { recordNotificationRead } from '../utils/cache'

/** Marks a notification read; one that is already read sends nothing */
export function useMarkNotificationRead(organizationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (notification: NotificationItem) => (notification.read_at ? notification : notificationsApi.markRead({ organizationId, notificationId: notification.id })),
    onSuccess: (notification, original) => recordNotificationRead({ queryClient, organizationId, notification, wasUnread: !original.read_at }),
  })
}
