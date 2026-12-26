import { defineMessages } from '#/lib/i18n'

export const embeddedCheckoutDialogMessages = defineMessages({
  en: {
    paySecurely: "Pay securely",
    closePayment: "Close payment",
    cardPaymentsArenT: "Card payments aren’t set up on this site yet. Add the Stripe publishable key and reload.",
    payFor: ({ description }: { description: string | number }) => `Pay ${description}`,
  },
  sq: {
    paySecurely: "Paguani në mënyrë të sigurt",
    closePayment: "Mbyll pagesën",
    cardPaymentsArenT: "Pagesat me kartë ende nuk janë konfiguruar në këtë faqe. Shtoni çelësin publik të Stripe dhe ringarkoni.",
    payFor: ({ description }: { description: string | number }) => `Paguaj ${description}`,
  },
})
