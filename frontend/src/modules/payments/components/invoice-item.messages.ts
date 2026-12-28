import { defineMessages } from '#/lib/i18n'

export const invoiceItemMessages = defineMessages({
  en: {
    paidWithCredit: 'Paid with credit',
    partlyWithCredit: ({ credit, rest }: { credit: string; rest: string }) => `${credit} paid with credit, ${rest} paid online`,
    partlyWithCreditOpen: ({ credit, rest }: { credit: string; rest: string }) => `${credit} paid with credit, ${rest} left to pay`,
    receipt: "Receipt",
    paidOn: 'Paid',
    dueOn: 'Due',
    receiptFor: ({ description }: { description: string | number }) => `Receipt for ${description}`,
  },
  sq: {
    paidWithCredit: 'Paguar me kredi',
    partlyWithCredit: ({ credit, rest }: { credit: string; rest: string }) => `${credit} paguar me kredi, ${rest} paguar online`,
    partlyWithCreditOpen: ({ credit, rest }: { credit: string; rest: string }) => `${credit} paguar me kredi, ${rest} mbeten për t’u paguar`,
    receipt: "Dëftesa",
    paidOn: 'Paguar më',
    dueOn: 'Afati',
    receiptFor: ({ description }: { description: string | number }) => `Dëftesa për ${description}`,
  },
})
