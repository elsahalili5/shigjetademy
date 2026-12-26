import { defineMessages } from '#/lib/i18n'

export const handInRowMessages = defineMessages({
  en: {
    open: "Open",
    openHandIn: ({ name }: { name: string | number }) => `Open ${name}’s hand-in`,
  },
  sq: {
    open: "Hap",
    openHandIn: ({ name }: { name: string | number }) => `Hap dorëzimin e ${name}`,
  },
})
