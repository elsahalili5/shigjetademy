import { useQuery } from '@tanstack/react-query'
import { platformNotificationsApi } from '../api/platform-notifications-api'
import { NOTIFICATION_POLL_INTERVAL_MS, platformNotificationQueryKeys } from '../utils/query-keys'

/** How many platform notifications the admin hasn't opened yet; polled for the bell's badge */
export function usePlatformNotificationUnreadCount() {
  return useQuery({
    queryKey: platformNotificationQueryKeys.unreadCount,
    queryFn: platformNotificationsApi.getUnreadCount,
    refetchInterval: NOTIFICATION_POLL_INTERVAL_MS,
  })
}
