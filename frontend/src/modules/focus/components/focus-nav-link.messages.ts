import { defineMessages } from '#/lib/i18n'

export const focusNavLinkMessages = defineMessages({
  en: {
    done: "Done",
    focus: "Focus",
    focusCountdown: ({ countdown }: { countdown: string | number }) => `Focus, ${countdown}`,
  },
  sq: {
    done: "Gati",
    focus: "Përqendrim",
    focusCountdown: ({ countdown }: { countdown: string | number }) => `Përqendrim, ${countdown}`,
  },
})
