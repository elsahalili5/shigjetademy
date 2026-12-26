import { defineMessages } from '#/lib/i18n'

export const resultRowMessages = defineMessages({
  en: {
    absent: "Absent",
    pointsFor: ({ name }: { name: string | number }) => `Points for ${name}`,
    noteFor: ({ name }: { name: string | number }) => `Note for ${name}`,
    wasAbsent: (name: string) => `${name} was absent`,
  },
  sq: {
    absent: "Mungoi",
    pointsFor: ({ name }: { name: string | number }) => `Pikët për ${name}`,
    noteFor: ({ name }: { name: string | number }) => `Shënim për ${name}`,
    wasAbsent: (name: string) => `${name} mungoi`,
  },
})
