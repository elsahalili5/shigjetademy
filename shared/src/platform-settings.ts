// The platform settings form and the endpoints that store it share these schemas.
import { z } from 'zod'

const DEFAULT_PLATFORM_NAME = 'Shigjetademy'
const ANNOUNCEMENT_MAX_LENGTH = 300

/** The platform's settings until an admin saves their own */
const getDefaultPlatformSettings = (): PlatformSettings => ({
  platform_name: DEFAULT_PLATFORM_NAME,
  logo_url: null,
  maintenance_mode: false,
  maintenance_message: null,
  announcement_message: null,
  announcement_ends_on: null,
})

/** A settings row as the database holds it */
type StoredPlatformSettings = {
  platform_name: string
  logo_url: string | null
  maintenance_mode: boolean
  maintenance_message: string | null
  announcement_message: string | null
  announcement_ends_on: Date | null
}

type ResolvePlatformSettingsParams = {
  stored: StoredPlatformSettings | null
}

/** The platform's saved settings, or the defaults when it has none yet */
export const resolvePlatformSettings = ({ stored }: ResolvePlatformSettingsParams): PlatformSettings =>
  stored ? { ...stored, announcement_ends_on: stored.announcement_ends_on?.toISOString().slice(0, 10) ?? null } : getDefaultPlatformSettings()

export const updatePlatformSettingsSchema = z.object({
  platform_name: z.string().trim().min(1, 'Enter a platform name.'),
  logo_url: z.union([z.literal(''), z.url({ protocol: /^https?$/, error: 'Enter a full web address, like https://school.org/logo.png.' })]).optional(),
  maintenance_mode: z.boolean(),
  maintenance_message: z.string().trim().optional(),
  announcement_message: z.string().trim().max(ANNOUNCEMENT_MAX_LENGTH, `Keep it under ${ANNOUNCEMENT_MAX_LENGTH} characters.`).optional(),
  /** The last day it shows; empty for until it is cleared */
  announcement_ends_on: z.union([z.literal(''), z.iso.date('Choose a date.')]).optional(),
})

export type UpdatePlatformSettingsInput = z.infer<typeof updatePlatformSettingsSchema>

/** How the whole platform runs: its name, logo, maintenance mode, and the announcement every school's dashboard shows */
export type PlatformSettings = {
  platform_name: string
  logo_url: string | null
  maintenance_mode: boolean
  maintenance_message: string | null
  announcement_message: string | null
  /** The last day the announcement shows, "2026-12-31"; null for until it is cleared */
  announcement_ends_on: string | null
}

/** The announcement as a school's dashboard reads it; none while it is empty or past its last day */
export type PlatformAnnouncement = { message: string; ends_on: string | null }
