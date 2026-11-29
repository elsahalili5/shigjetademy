import { useQuery } from '@tanstack/react-query'
import { platformNotificationsApi } from '../api/platform-notifications-api'
import { NOTIFICATION_POLL_INTERVAL_MS, platformNotificationQueryKeys } from '../utils/query-keys'

/** The platform admin's latest notifications, newest first; refetched while the bell's list is open */
export function usePlatformNotifications() {
  return useQuery({
    queryKey: platformNotificationQueryKeys.list,
    queryFn: platformNotificationsApi.list,
    refetchInterval: NOTIFICATION_POLL_INTERVAL_MS,
  })
}
