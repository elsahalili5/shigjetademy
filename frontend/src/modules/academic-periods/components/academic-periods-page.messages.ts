import { defineMessages } from '#/lib/i18n'

export const academicPeriodsPageMessages = defineMessages({
  en: {
    academicPeriods: "Academic periods",
    addYear: "Add year",
    schoolYears: "School years",
    addedName: ({ name }: { name: string | number }) => `Added ${name}.`,
    savedName: ({ name }: { name: string | number }) => `Saved ${name}.`,
    deletedNewCurrent: ({ name, current }: { name: string | number; current: string | number }) => `Deleted ${name}. ${current} is now the current year.`,
    deletedYear: ({ name }: { name: string | number }) => `Deleted ${name}.`,
    deletedPeriod: ({ name }: { name: string | number }) => `Deleted ${name}.`,
    ownerOnly: 'only the owner and permitted admins can change these',
  },
  sq: {
    academicPeriods: "Periudhat akademike",
    addYear: "Shto vit",
    schoolYears: "Vitet shkollore",
    addedName: ({ name }: { name: string | number }) => `U shtua ${name}.`,
    savedName: ({ name }: { name: string | number }) => `U ruajt ${name}.`,
    deletedNewCurrent: ({ name, current }: { name: string | number; current: string | number }) => `U fshi ${name}. ${current} tani është viti aktual.`,
    deletedYear: ({ name }: { name: string | number }) => `U fshi ${name}.`,
    deletedPeriod: ({ name }: { name: string | number }) => `U fshi ${name}.`,
    ownerOnly: 'vetëm pronari dhe administratorët e lejuar mund t’i ndryshojnë këto',
  },
})
