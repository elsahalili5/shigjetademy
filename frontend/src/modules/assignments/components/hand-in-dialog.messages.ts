import { defineMessages } from '#/lib/i18n'

export const handInDialogMessages = defineMessages({
  en: {
    replaceHandIn: "Replace hand-in",
    handIn: "Hand in",
    yourAnswer: "Your answer",
    file: "File",
    optionalReplacesTheFile: "Optional, replaces the file you handed in",
    optionalUpTo20: "Optional, up to 20 MB",
    keep: (name: string) => `Keep ${name}`,
  },
  sq: {
    replaceHandIn: "Zëvendëso dorëzimin",
    handIn: "Dorëzo",
    yourAnswer: "Përgjigjja juaj",
    file: "Skedari",
    optionalReplacesTheFile: "Opsional, zëvendëson skedarin që dorëzuat",
    optionalUpTo20: "Opsional, deri në 20 MB",
    keep: (name: string) => `Mbaj ${name}`,
  },
})
