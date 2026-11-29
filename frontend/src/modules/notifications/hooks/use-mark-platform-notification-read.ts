import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { NotificationItem } from '@shigjetademy/shared/notifications'
import { platformNotificationsApi } from '../api/platform-notifications-api'
import { recordPlatformNotificationRead } from '../utils/cache'

/** Marks a platform notification read; one that is already read sends nothing */
export function useMarkPlatformNotificationRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (notification: NotificationItem) => (notification.read_at ? notification : platformNotificationsApi.markRead(notification.id)),
    onSuccess: (notification, original) => recordPlatformNotificationRead({ queryClient, notification, wasUnread: !original.read_at }),
  })
}
