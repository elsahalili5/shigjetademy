import { useMutation, useQueryClient } from '@tanstack/react-query'
import { platformNotificationsApi } from '../api/platform-notifications-api'
import { recordAllPlatformNotificationsRead } from '../utils/cache'

/** Marks every platform notification read and clears its unread count */
export function useMarkAllPlatformNotificationsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: platformNotificationsApi.markAllRead,
    onSuccess: () => recordAllPlatformNotificationsRead({ queryClient }),
  })
}
