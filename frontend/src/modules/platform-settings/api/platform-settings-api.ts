import { apiClient } from '#/api/client'
import type { PlatformAnnouncement, PlatformSettings, UpdatePlatformSettingsInput } from '@shigjetademy/shared/platform-settings'

export const platformSettingsApi = {
  get: () => apiClient.get<PlatformSettings>('/platform/settings'),
  /** The notice every school's dashboard shows, or null when there is none */
  announcement: () => apiClient.get<PlatformAnnouncement | null>('/platform/announcement'),
  update: (input: UpdatePlatformSettingsInput) => apiClient.put<PlatformSettings, UpdatePlatformSettingsInput>('/platform/settings', input),
}
