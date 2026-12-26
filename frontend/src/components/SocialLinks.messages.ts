import { defineMessages } from '#/lib/i18n'

export const socialLinksMessages = defineMessages({
  en: {
    list: "Shigjetademy on social media",
    soon: (name: string) => `${name} (coming soon)`,
    soonTitle: (name: string) => `${name} · coming soon`,
  },
  sq: {
    list: "Shigjetademy në rrjetet sociale",
    soon: (name: string) => `${name} (së shpejti)`,
    soonTitle: (name: string) => `${name} · së shpejti`,
  },
})
