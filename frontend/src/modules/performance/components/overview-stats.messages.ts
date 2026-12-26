import { defineMessages } from '#/lib/i18n'

export const overviewStatsMessages = defineMessages({
  en: {
    average: "Average",
    groups: "Groups",
    missingAssignments: "Missing assignments",
    studentsBelow: ({ percent }: { percent: string | number }) => `Students below ${percent}`,
  },
  sq: {
    average: "Mesatarja",
    groups: "Grupet",
    missingAssignments: "Detyra që mungojnë",
    studentsBelow: ({ percent }: { percent: string | number }) => `Nxënës nën ${percent}`,
  },
})
