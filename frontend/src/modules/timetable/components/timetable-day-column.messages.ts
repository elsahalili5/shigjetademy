import { defineMessages } from '#/lib/i18n'

export const timetableDayColumnMessages = defineMessages({
  en: {
    today: "Today",
    nothingPlanned: "Nothing planned",
    moved: "Moved",
    due: (time: string) => `Due ${time}`,
    test: (time: string) => `Test ${time}`,
  },
  sq: {
    today: "Sot",
    nothingPlanned: "Asgjë e planifikuar",
    moved: "Zhvendosur",
    due: (time: string) => `Afati ${time}`,
    test: (time: string) => `Test ${time}`,
  },
})
