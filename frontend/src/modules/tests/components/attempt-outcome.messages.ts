import { defineMessages } from '#/lib/i18n'

export const attemptOutcomeMessages = defineMessages({
  en: {
    resultsReleased: "Results released",
    submitted: "Submitted",
    yourResultShowsHere: "Your result shows here once your lecturer releases it.",
    yourAnswers: "Your answers",
    notMarked: "Not marked",
    handedIn: (time: string) => `Handed in ${time}.`,
  },
  sq: {
    resultsReleased: "Rezultatet u publikuan",
    submitted: "Dorëzuar",
    yourResultShowsHere: "Rezultati juaj shfaqet këtu sapo ligjëruesi ta publikojë.",
    yourAnswers: "Përgjigjet tuaja",
    notMarked: "Pa vlerësuar",
    handedIn: (time: string) => `Dorëzuar më ${time}.`,
  },
})
