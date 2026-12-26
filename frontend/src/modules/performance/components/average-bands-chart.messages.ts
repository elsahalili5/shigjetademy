import { defineMessages } from '#/lib/i18n'

export const averageBandsChartMessages = defineMessages({
  en: {
    studentsByAverage: "Students by average",
    averaging: (band: string) => `Averaging ${band}`,
  },
  sq: {
    studentsByAverage: "Nxënësit sipas mesatares",
    averaging: (band: string) => `Mesatarja ${band}`,
  },
})
