import { defineMessages } from '#/lib/i18n'

export const groupReportTableMessages = defineMessages({
  en: {
    student: "Student",
    average: "Average",
    marked: "Marked",
    studentsIn: ({ group }: { group: string | number }) => `Students in ${group}`,
    missing: 'Missing',
    assignmentsSuffix: ' assignments',
  },
  sq: {
    student: "Nxënësi",
    average: "Mesatarja",
    marked: "Vlerësuar",
    studentsIn: ({ group }: { group: string | number }) => `Nxënësit në ${group}`,
    missing: 'Mungojnë',
    assignmentsSuffix: ' detyra',
  },
})
