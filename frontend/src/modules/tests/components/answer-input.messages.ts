import { defineMessages } from '#/lib/i18n'

export const answerInputMessages = defineMessages({
  en: {
    chooseEveryCorrectOption: "Choose every correct option.",
    yourAnswer: "Your answer",
    question: (number: number) => `Question ${number}`,
  },
  sq: {
    chooseEveryCorrectOption: "Zgjidhni çdo opsion të saktë.",
    yourAnswer: "Përgjigjja juaj",
    question: (number: number) => `Pyetja ${number}`,
  },
})
