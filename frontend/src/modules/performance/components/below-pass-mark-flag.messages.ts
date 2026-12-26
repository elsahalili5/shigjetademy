import { defineMessages } from '#/lib/i18n'

export const belowPassMarkFlagMessages = defineMessages({
  en: {
    below: (percent: string) => `Below ${percent}`,
  },
  sq: {
    below: (percent: string) => `Nën ${percent}`,
  },
})
