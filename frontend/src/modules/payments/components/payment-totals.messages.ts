import { defineMessages } from '#/lib/i18n'

export const paymentTotalsMessages = defineMessages({
  en: {
    noPaymentsYetTotals: "No payments yet. Totals show here once someone pays.",
    collected: "Collected",
    refunded: "Refunded",
    platformFee: "Platform fee",
    totalsIn: ({ currency }: { currency: string | number }) => `Totals in ${currency}`,
    paidBy: 'Paid by students and parents',
    givenBack: 'Given back',
    keptBy: 'Kept by Shigjetademy, less refunded fees',
    collectedLess: 'Collected, less the fee and refunds',
  },
  sq: {
    noPaymentsYetTotals: "Ende pa pagesa. Totalet shfaqen këtu sapo dikush të paguajë.",
    collected: "Mbledhur",
    refunded: "Rimbursuar",
    platformFee: "Tarifa e platformës",
    totalsIn: ({ currency }: { currency: string | number }) => `Totalet në ${currency}`,
    paidBy: 'Paguar nga nxënësit dhe prindërit',
    givenBack: 'Kthyer',
    keptBy: 'Mbajtur nga Shigjetademy, pa tarifat e rimbursuara',
    collectedLess: 'Mbledhur, pa tarifën dhe rimbursimet',
  },
})
