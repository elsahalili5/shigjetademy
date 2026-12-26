import { defineMessages } from '#/lib/i18n'

export const resultsSheetMessages = defineMessages({
  en: {
    student: "Student",
    absent: "Absent",
    note: "Note",
    resultsSavedStudentsSee: "Results saved. Students see them now.",
    saving: "Saving…",
    saveResults: "Save results",
    resultsFor: ({ title }: { title: string | number }) => `Results for ${title}`,
  },
  sq: {
    student: "Nxënësi",
    absent: "Mungoi",
    note: "Shënim",
    resultsSavedStudentsSee: "Rezultatet u ruajtën. Nxënësit i shohin tani.",
    saving: "Duke ruajtur…",
    saveResults: "Ruaj rezultatet",
    resultsFor: ({ title }: { title: string | number }) => `Rezultatet për ${title}`,
  },
})
