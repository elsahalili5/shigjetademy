import { defineMessages } from '#/lib/i18n'

export const studentAssignmentItemMessages = defineMessages({
  en: {
    closed: "Closed",
    replaceHandIn: "Replace hand-in",
    handIn: "Hand in",
    late: "Late",
    marked: "Marked",
    replaceFor: ({ title }: { title: string | number }) => `Replace hand-in for ${title}`,
    handInTitle: ({ title }: { title: string | number }) => `Hand in ${title}`,
    due: 'Due',
    handedInAt: 'Handed in',
  },
  sq: {
    closed: "E mbyllur",
    replaceHandIn: "Zëvendëso dorëzimin",
    handIn: "Dorëzo",
    late: "Me vonesë",
    marked: "Vlerësuar",
    replaceFor: ({ title }: { title: string | number }) => `Zëvendëso dorëzimin për ${title}`,
    handInTitle: ({ title }: { title: string | number }) => `Dorëzo ${title}`,
    due: 'Afati',
    handedInAt: 'Dorëzuar më',
  },
})
