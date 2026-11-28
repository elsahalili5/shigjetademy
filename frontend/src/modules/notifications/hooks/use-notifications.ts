import { useQuery } from '@tanstack/react-query'
import { notificationsApi } from '../api/notifications-api'
import { NOTIFICATION_POLL_INTERVAL_MS, notificationQueryKeys } from '../utils/query-keys'

/** The member's latest notifications, newest first; refetched while the bell's list is open */
export function useNotifications(organizationId: string) {
  return useQuery({
    queryKey: notificationQueryKeys.list(organizationId),
    queryFn: () => notificationsApi.list(organizationId),
    refetchInterval: NOTIFICATION_POLL_INTERVAL_MS,
  })
}
