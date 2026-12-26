import { defineMessages } from '#/lib/i18n'

export const refundDialogMessages = defineMessages({
  en: {
    refundPayment: "Refund payment",
    refund: "Refund",
    amountBetween: ({ min, max }: { min: string | number; max: string | number }) => `Enter an amount between ${min} and ${max}.`,
    refundable: ({ paid, left }: { paid: string; left: string }) => `Paid ${paid}, ${left} can still be refunded. The platform fee is given back in proportion.`,
  },
  sq: {
    refundPayment: "Rimburso pagesën",
    refund: "Rimburso",
    amountBetween: ({ min, max }: { min: string | number; max: string | number }) => `Shkruani një shumë mes ${min} dhe ${max}.`,
    refundable: ({ paid, left }: { paid: string; left: string }) => `U paguan ${paid}, ${left} mund të rimbursohen ende. Tarifa e platformës kthehet në përpjesëtim.`,
  },
})
