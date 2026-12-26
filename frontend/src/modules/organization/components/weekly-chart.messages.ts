import { defineMessages } from '#/lib/i18n'

export const weeklyChartMessages = defineMessages({
  en: {
    thisWeek: "This week",
    perWeek: ({ metric, summary }: { metric: string | number; summary: string | number }) => `${metric} per week. ${summary}`,
  },
  sq: {
    thisWeek: "Këtë javë",
    perWeek: ({ metric, summary }: { metric: string | number; summary: string | number }) => `${metric} në javë. ${summary}`,
  },
})
