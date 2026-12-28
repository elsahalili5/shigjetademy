import { useMutation, useQueryClient } from '@tanstack/react-query'
import { platformSettingsApi } from '../api/platform-settings-api'
import type { PlatformAnnouncement, PlatformSettings } from '@shigjetademy/shared/platform-settings'
import { PLATFORM_ANNOUNCEMENT_QUERY_KEY } from './use-platform-announcement'
import { platformSettingsQueryKey } from './use-platform-settings'

/** The announcement as the server would now answer it: none while empty or past its last day */
const toAnnouncement = ({ announcement_message: message, announcement_ends_on: endsOn }: PlatformSettings): PlatformAnnouncement | null => {
  if (!message) return null
  if (endsOn && endsOn < new Date().toISOString().slice(0, 10)) return null
  return { message, ends_on: endsOn }
}

// The saved settings replace the cached ones, so the page and the announcement strip show them at once
export function useUpdatePlatformSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: platformSettingsApi.update,
    onSuccess: (saved) => {
      queryClient.setQueryData(platformSettingsQueryKey, saved)
      queryClient.setQueryData(PLATFORM_ANNOUNCEMENT_QUERY_KEY, toAnnouncement(saved))
    },
  })
}
