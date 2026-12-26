import { defineMessages } from '#/lib/i18n'

export const assignmentFormDialogMessages = defineMessages({
  en: {
    setAssignment: "Set assignment",
    forGroup: ({ group, course }: { group: string | number; course: string | number }) => `For ${group} · ${course}. Its students see it once it is set.`,
  },
  sq: {
    setAssignment: "Cakto detyrën",
    forGroup: ({ group, course }: { group: string | number; course: string | number }) => `Për ${group} · ${course}. Nxënësit e shohin sapo të caktohet.`,
  },
})
