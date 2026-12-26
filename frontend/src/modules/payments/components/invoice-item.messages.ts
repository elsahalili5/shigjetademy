import { defineMessages } from '#/lib/i18n'

export const invoiceItemMessages = defineMessages({
  en: {
    receipt: "Receipt",
    paidOn: 'Paid',
    dueOn: 'Due',
    receiptFor: ({ description }: { description: string | number }) => `Receipt for ${description}`,
  },
  sq: {
    receipt: "Dëftesa",
    paidOn: 'Paguar më',
    dueOn: 'Afati',
    receiptFor: ({ description }: { description: string | number }) => `Dëftesa për ${description}`,
  },
})
