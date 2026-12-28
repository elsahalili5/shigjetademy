import { useQuery } from '@tanstack/react-query'
import { platformSettingsApi } from '../api/platform-settings-api'

export const PLATFORM_ANNOUNCEMENT_QUERY_KEY = ['platform', 'announcement'] as const

// A notice changes rarely, so a few minutes between checks is plenty
const ANNOUNCEMENT_STALE_MS = 5 * 60 * 1000

/** The announcement Shigjetademy shows at the top of every school's dashboard */
export function usePlatformAnnouncement() {
  return useQuery({ queryKey: PLATFORM_ANNOUNCEMENT_QUERY_KEY, queryFn: platformSettingsApi.announcement, staleTime: ANNOUNCEMENT_STALE_MS })
}
