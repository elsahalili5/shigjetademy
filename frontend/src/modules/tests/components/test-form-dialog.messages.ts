import { defineMessages } from '#/lib/i18n'

export const testFormDialogMessages = defineMessages({
  en: {
    setTest: "Set test",
    forGroup: ({ group, course }: { group: string | number; course: string | number }) => `For ${group} · ${course}. Its students see it once it is set.`,
  },
  sq: {
    setTest: "Cakto testin",
    forGroup: ({ group, course }: { group: string | number; course: string | number }) => `Për ${group} · ${course}. Nxënësit e shohin sapo të caktohet.`,
  },
})
