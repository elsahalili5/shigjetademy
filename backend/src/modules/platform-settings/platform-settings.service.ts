import { prisma } from '@lib/prisma.ts'
import { resolvePlatformSettings } from '@shigjetademy/shared/platform-settings'
import type { PlatformAnnouncement } from '@shigjetademy/shared/platform-settings'
import type { UpdatePlatformSettingsInput } from './platform-settings.types.ts'

// One row for the whole platform
const PLATFORM_SETTINGS_ID = 1

const settingsSelect = { platform_name: true, logo_url: true, maintenance_mode: true, maintenance_message: true, announcement_message: true, announcement_ends_on: true } as const

// authMiddleware reads these settings on every authenticated request to check maintenance mode,
// so a short-lived cache keeps that from hitting the database each time; a save clears it at once
const CACHE_TTL_MS = 5000
let cached: { settings: ReturnType<typeof resolvePlatformSettings>; expires_at: number } | null = null

type UpdateSettingsParams = {
  actorId: string
  data: UpdatePlatformSettingsInput
}

/** Tests truncate the table directly, bypassing updateSettings, so they clear this too to start from a clean cache */
export const clearPlatformSettingsCache = () => {
  cached = null
}

/** The form's values as the row stores them: empty text and an empty day are nothing */
const toStored = ({ announcement_ends_on, ...data }: UpdatePlatformSettingsInput) => ({
  ...data,
  logo_url: data.logo_url || null,
  maintenance_message: data.maintenance_message || null,
  announcement_message: data.announcement_message || null,
  announcement_ends_on: announcement_ends_on ? new Date(`${announcement_ends_on}T00:00:00.000Z`) : null,
})

export const PlatformSettingsService = {
  // The platform without a row yet reads the defaults; the row is written on the first save
  getSettings: async () => {
    if (cached && cached.expires_at > Date.now()) {
      return cached.settings
    }
    const stored = await prisma.platformSettings.findUnique({ where: { id: PLATFORM_SETTINGS_ID }, select: settingsSelect })
    const settings = resolvePlatformSettings({ stored })
    cached = { settings, expires_at: Date.now() + CACHE_TTL_MS }
    return settings
  },

  updateSettings: async ({ actorId, data }: UpdateSettingsParams) => {
    const settings = await prisma.$transaction(async (tx) => {
      const settings = await tx.platformSettings.upsert({
        where: { id: PLATFORM_SETTINGS_ID },
        update: toStored(data),
        create: { id: PLATFORM_SETTINGS_ID, ...toStored(data) },
        select: settingsSelect,
      })
      await tx.activityLog.create({ data: { actor_id: actorId, action: 'PLATFORM_SETTINGS_UPDATED', organization_id: null } })
      return settings
    })
    cached = null
    return resolvePlatformSettings({ stored: settings })
  },

  /** The announcement every school's dashboard shows, or null while it is empty or past its last day */
  getAnnouncement: async (now = new Date()): Promise<PlatformAnnouncement | null> => {
    const { announcement_message, announcement_ends_on } = await PlatformSettingsService.getSettings()
    if (!announcement_message) return null
    if (announcement_ends_on && announcement_ends_on < now.toISOString().slice(0, 10)) return null
    return { message: announcement_message, ends_on: announcement_ends_on }
  },
}
