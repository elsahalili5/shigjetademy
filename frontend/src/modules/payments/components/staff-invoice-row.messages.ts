import { defineMessages } from '#/lib/i18n'

export const staffInvoiceRowMessages = defineMessages({
  en: {
    paidWithCredit: 'Paid with credit',
    partlyWithCredit: ({ credit, rest }: { credit: string; rest: string }) => `${credit} paid with credit, ${rest} paid online`,
    partlyWithCreditOpen: ({ credit, rest }: { credit: string; rest: string }) => `${credit} paid with credit, ${rest} left to pay`,
    refund: "Refund",
    confirmVoid: "Confirm void",
    keep: "Keep",
    void: "Void",
    paidOn: 'Paid',
    dueOn: 'Due',
    overdueSuffix: ' · overdue',
    refunded: (amount: string) => `${amount} refunded`,
    refundFor: ({ description, first, last }: { description: string | number; first: string | number; last: string | number }) => `Refund ${description} for ${first} ${last}`,
    voidFor: ({ description, first, last }: { description: string | number; first: string | number; last: string | number }) => `Void ${description} for ${first} ${last}`,
  },
  sq: {
    paidWithCredit: 'Paguar me kredi',
    partlyWithCredit: ({ credit, rest }: { credit: string; rest: string }) => `${credit} paguar me kredi, ${rest} paguar online`,
    partlyWithCreditOpen: ({ credit, rest }: { credit: string; rest: string }) => `${credit} paguar me kredi, ${rest} mbeten për t’u paguar`,
    refund: "Rimburso",
    confirmVoid: "Konfirmo anulimin",
    keep: "Mbaje",
    void: "Anulo",
    paidOn: 'Paguar më',
    dueOn: 'Afati',
    overdueSuffix: ' · me vonesë',
    refunded: (amount: string) => `${amount} rimbursuar`,
    refundFor: ({ description, first, last }: { description: string | number; first: string | number; last: string | number }) => `Rimburso ${description} për ${first} ${last}`,
    voidFor: ({ description, first, last }: { description: string | number; first: string | number; last: string | number }) => `Anulo ${description} për ${first} ${last}`,
  },
})
