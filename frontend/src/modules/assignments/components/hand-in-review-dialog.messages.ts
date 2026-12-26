import { defineMessages } from '#/lib/i18n'

export const handInReviewDialogMessages = defineMessages({
  en: {
    late: "Late",
    notMarked: "Not marked.",
    handedIn: ({ time }: { time: string | number }) => `Handed in ${time}`,
  },
  sq: {
    late: "Me vonesë",
    notMarked: "Pa vlerësuar.",
    handedIn: ({ time }: { time: string | number }) => `Dorëzuar më ${time}`,
  },
})
