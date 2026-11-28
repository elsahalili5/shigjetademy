import { useQuery } from '@tanstack/react-query'
import { notificationsApi } from '../api/notifications-api'
import { NOTIFICATION_POLL_INTERVAL_MS, notificationQueryKeys } from '../utils/query-keys'

/** How many notifications the member hasn't opened yet; polled for the bell's badge */
export function useNotificationUnreadCount(organizationId: string) {
  return useQuery({
    queryKey: notificationQueryKeys.unreadCount(organizationId),
    queryFn: () => notificationsApi.getUnreadCount(organizationId),
    refetchInterval: NOTIFICATION_POLL_INTERVAL_MS,
  })
}
