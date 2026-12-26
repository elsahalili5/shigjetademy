import { defineMessages } from '#/lib/i18n'

export const questionFieldsMessages = defineMessages({
  en: {
    kind: "Kind",
    points: "Points",
    question2: "Question",
    options: "Options",
    correct: "Correct",
    question: (number: number) => `Question ${number}`,
    moveUp: ({ number }: { number: string | number }) => `Move question ${number} up`,
    moveDown: ({ number }: { number: string | number }) => `Move question ${number} down`,
    removeQuestion: ({ number }: { number: string | number }) => `Remove question ${number}`,
    optionOf: ({ letter, number }: { letter: string | number; number: string | number }) => `Option ${letter} of question ${number}`,
    removeOption: ({ letter, number }: { letter: string | number; number: string | number }) => `Remove option ${letter} of question ${number}`,
  },
  sq: {
    kind: "Lloji",
    points: "Pikët",
    question2: "Pyetja",
    options: "Opsionet",
    correct: "E saktë",
    question: (number: number) => `Pyetja ${number}`,
    moveUp: ({ number }: { number: string | number }) => `Lëviz pyetjen ${number} lart`,
    moveDown: ({ number }: { number: string | number }) => `Lëviz pyetjen ${number} poshtë`,
    removeQuestion: ({ number }: { number: string | number }) => `Hiq pyetjen ${number}`,
    optionOf: ({ letter, number }: { letter: string | number; number: string | number }) => `Opsioni ${letter} i pyetjes ${number}`,
    removeOption: ({ letter, number }: { letter: string | number; number: string | number }) => `Hiq opsionin ${letter} të pyetjes ${number}`,
  },
})
