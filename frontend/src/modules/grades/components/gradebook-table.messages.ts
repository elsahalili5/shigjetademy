import { defineMessages } from '#/lib/i18n'

export const gradebookTableMessages = defineMessages({
  en: {
    student: "Student",
    outOf: (points: number) => `· out of ${points}`,
    gradebookFor: ({ group }: { group: string | number }) => `Gradebook for ${group}`,
  },
  sq: {
    student: "Nxënësi",
    outOf: (points: number) => `· nga ${points}`,
    gradebookFor: ({ group }: { group: string | number }) => `Regjistri i notave për ${group}`,
  },
})
