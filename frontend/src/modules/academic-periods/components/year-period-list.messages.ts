import { defineMessages } from '#/lib/i18n'

export const yearPeriodListMessages = defineMessages({
  en: {
    edit: "Edit",
    delete: "Delete",
    keep: "Keep",
    deleteName: ({ name }: { name: string | number }) => `Delete ${name}`,
  },
  sq: {
    edit: "Ndrysho",
    delete: "Fshi",
    keep: "Mbaje",
    deleteName: ({ name }: { name: string | number }) => `Fshi ${name}`,
  },
})
