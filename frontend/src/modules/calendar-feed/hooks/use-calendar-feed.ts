import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { calendarFeedApi } from '../api/calendar-feed-api'

const calendarFeedQueryKey = (organizationId: string) => ['calendar-feed', organizationId] as const

/** The member's private calendar link, and an action that creates or replaces it */
export function useCalendarFeed({ organizationId, isEnabled }: { organizationId: string; isEnabled: boolean }) {
  const queryClient = useQueryClient()
  const link = useQuery({ queryKey: calendarFeedQueryKey(organizationId), queryFn: () => calendarFeedApi.getLink(organizationId), enabled: isEnabled })
  const reset = useMutation({
    mutationFn: () => calendarFeedApi.resetLink(organizationId),
    onSuccess: (data) => queryClient.setQueryData(calendarFeedQueryKey(organizationId), data),
  })
  return { link, reset }
}
