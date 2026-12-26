import { defineMessages } from '#/lib/i18n'

export const groupOverviewTableMessages = defineMessages({
  en: {
    group: "Group",
    students: "Students",
    average: "Average",
    marked: "Marked",
    missingAssignments: "Missing assignments",
    groupsIn: (term: string | null) => `Groups in ${term ?? 'all terms'}`,
  },
  sq: {
    group: "Grupi",
    students: "Nxënës",
    average: "Mesatarja",
    marked: "Vlerësuar",
    missingAssignments: "Detyra që mungojnë",
    groupsIn: (term: string | null) => `Grupet në ${term ?? 'të gjitha semestrat'}`,
  },
})
