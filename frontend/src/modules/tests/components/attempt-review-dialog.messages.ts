import { defineMessages } from '#/lib/i18n'

export const attemptReviewDialogMessages = defineMessages({
  en: {
    answers: "Answers",
    theirAnswersNextTo: "Their answers next to the correct ones, with marks.",
    takingItNow: "Taking it now",
    fullyMarked: "Fully marked",
    marksSaved: "Marks saved.",
    saving: "Saving…",
    saveMarks: "Save marks",
    pointsFor: (number: number) => `Points for question ${number}`,
    noteFor: (number: number) => `Note for question ${number}`,
    toMark: 'To mark',
    countToMark: (count: number) => `${count} to mark`,
  },
  sq: {
    answers: "Përgjigjet",
    theirAnswersNextTo: "Përgjigjet e tyre pranë atyre të sakta, me nota.",
    takingItNow: "Duke e bërë tani",
    fullyMarked: "Plotësisht e vlerësuar",
    marksSaved: "Notat u ruajtën.",
    saving: "Duke ruajtur…",
    saveMarks: "Ruaj notat",
    pointsFor: (number: number) => `Pikët për pyetjen ${number}`,
    noteFor: (number: number) => `Shënim për pyetjen ${number}`,
    toMark: 'Për t’u vlerësuar',
    countToMark: (count: number) => `${count} për t’u vlerësuar`,
  },
})
