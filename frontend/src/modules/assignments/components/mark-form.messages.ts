import { defineMessages } from '#/lib/i18n'

export const markFormMessages = defineMessages({
  en: {
    points: "Points",
    feedback: "Feedback",
    markSavedTheStudent: "Mark saved. The student sees it now.",
    saving: "Saving…",
    saveMark: "Save mark",
    outOf: ({ maxPoints }: { maxPoints: string | number }) => `out of ${maxPoints}`,
  },
  sq: {
    points: "Pikët",
    feedback: "Komenti",
    markSavedTheStudent: "Nota u ruajt. Nxënësi e sheh tani.",
    saving: "Duke ruajtur…",
    saveMark: "Ruaj notën",
    outOf: ({ maxPoints }: { maxPoints: string | number }) => `nga ${maxPoints}`,
  },
})
