import { defineMessages } from '#/lib/i18n'

export const subjectInputMessages = defineMessages({
  en: {
    subjects: "Subjects",
    chosenSubjects: "Chosen subjects",
    addAnother: "Add another",
    likeMathematicsOrEnglish: "Like Mathematics or English",
    subjectSuggestions: "Subject suggestions",
    pressEnterOrA: "Press Enter or a comma to add a subject.",
    removeSubject: ({ subject }: { subject: string | number }) => `Remove ${subject}`,
  },
  sq: {
    subjects: "Lëndët",
    chosenSubjects: "Lëndët e zgjedhura",
    addAnother: "Shto një tjetër",
    likeMathematicsOrEnglish: "Si Matematikë ose Anglisht",
    subjectSuggestions: "Sugjerime lëndësh",
    pressEnterOrA: "Shtypni Enter ose presje për të shtuar një lëndë.",
    removeSubject: ({ subject }: { subject: string | number }) => `Hiq ${subject}`,
  },
})
