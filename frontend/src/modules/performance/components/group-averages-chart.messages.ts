import { defineMessages } from '#/lib/i18n'

export const groupAveragesChartMessages = defineMessages({
  en: {
    groupAverages: "Group averages",
    passMark: "Pass mark",
    noMarksYet: "No marks yet",
    pointsOf: ({ points, max }: { points: number; max: number }) => `${points} of ${max} points`,
  },
  sq: {
    groupAverages: "Mesataret e grupeve",
    passMark: "Nota kaluese",
    noMarksYet: "Ende pa nota",
    pointsOf: ({ points, max }: { points: number; max: number }) => `${points} nga ${max} pikë`,
  },
})
