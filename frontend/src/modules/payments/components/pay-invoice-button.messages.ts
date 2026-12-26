import { defineMessages } from '#/lib/i18n'

export const payInvoiceButtonMessages = defineMessages({
  en: {
    openingPayment: "Opening payment…",
    confirmingPayment: "Confirming payment…",
    payNow: "Pay now",
    payFor: ({ description }: { description: string | number }) => `Pay ${description}`,
  },
  sq: {
    openingPayment: "Duke hapur pagesën…",
    confirmingPayment: "Duke konfirmuar pagesën…",
    payNow: "Paguaj tani",
    payFor: ({ description }: { description: string | number }) => `Paguaj ${description}`,
  },
})
