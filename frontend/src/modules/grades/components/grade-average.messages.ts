import { defineMessages } from '#/lib/i18n'

export const gradeAverageMessages = defineMessages({
  en: {
    pointsOf: ({ points, maxPoints }: { points: string | number; maxPoints: string | number }) => `${points} of ${maxPoints} points`,
  },
  sq: {
    pointsOf: ({ points, maxPoints }: { points: string | number; maxPoints: string | number }) => `${points} nga ${maxPoints} pikë`,
  },
})
