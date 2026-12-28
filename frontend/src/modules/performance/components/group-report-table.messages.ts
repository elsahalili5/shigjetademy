import { defineMessages } from '#/lib/i18n'

export const groupReportTableMessages = defineMessages({
  en: {
    student: "Student",
    average: "Average",
    marked: "Marked",
    studentsIn: ({ group }: { group: string | number }) => `Students in ${group}`,
    missing: 'Missing',
    assignmentsSuffix: ' assignments',
    certificate: 'Certificate',
    certificateFor: (name: string) => `Certificate for ${name}`,
  },
  sq: {
    student: "Nxënësi",
    average: "Mesatarja",
    marked: "Vlerësuar",
    studentsIn: ({ group }: { group: string | number }) => `Nxënësit në ${group}`,
    missing: 'Mungojnë',
    assignmentsSuffix: ' detyra',
    certificate: 'Certifikata',
    certificateFor: (name: string) => `Certifikata për ${name}`,
  },
})
