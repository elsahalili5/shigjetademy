import { defineMessages } from '#/lib/i18n'

export const studentGroupGradesMessages = defineMessages({
  en: {
    noAverageYet: "No average yet",
    noMarksYet: "No marks yet.",
    handedIn: "Handed in",
    missing: "Missing",
    absent: "Absent",
    noResultYet: "No result yet",
    notHeldYet: "Not held yet",
    notDueYet: "Not due yet",
    outOf: (points: number) => `· out of ${points}`,
    averageOf: ({ average }: { average: string | number }) => `Average ${average}`,
  },
  sq: {
    noAverageYet: "Ende pa mesatare",
    noMarksYet: "Ende pa nota.",
    handedIn: "Dorëzuar",
    missing: "Mungon",
    absent: "Mungoi",
    noResultYet: "Ende pa rezultat",
    notHeldYet: "Ende nuk është mbajtur",
    notDueYet: "Ende pa afat",
    outOf: (points: number) => `· nga ${points}`,
    averageOf: ({ average }: { average: string | number }) => `Mesatarja ${average}`,
  },
})
