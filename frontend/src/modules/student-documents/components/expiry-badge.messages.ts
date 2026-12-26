import { defineMessages } from '#/lib/i18n'

export const expiryBadgeMessages = defineMessages({
  en: {
    expired: (day: string) => `Expired ${day}`,
    soon: (day: string) => `Expires soon · ${day}`,
    expires: (day: string) => `Expires ${day}`,
  },
  sq: {
    expired: (day: string) => `Skadoi më ${day}`,
    soon: (day: string) => `Skadon së shpejti · ${day}`,
    expires: (day: string) => `Skadon më ${day}`,
  },
})
