import { useMutation, useQueryClient } from '@tanstack/react-query'
import { notificationsApi } from '../api/notifications-api'
import { recordAllNotificationsRead } from '../utils/cache'

/** Marks every notification read and clears the bell's badge */
export function useMarkAllNotificationsRead(organizationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => notificationsApi.markAllRead(organizationId),
    onSuccess: () => recordAllNotificationsRead({ queryClient, organizationId }),
  })
}
