import { defineMessages } from '#/lib/i18n'

export const recordsTotalsMessages = defineMessages({
  en: {
    nothingRecordedInThese: "Nothing recorded in these dates.",
    collected: "Collected",
    refunded: "Refunded",
    platformFee: "Platform fee",
    expenses: "Expenses",
    result: "Result",
    totalsIn: ({ currency }: { currency: string | number }) => `Totals in ${currency}`,
  },
  sq: {
    nothingRecordedInThese: "Asgjë e regjistruar në këto data.",
    collected: "Mbledhur",
    refunded: "Rimbursuar",
    platformFee: "Tarifa e platformës",
    expenses: "Shpenzimet",
    result: "Rezultati",
    totalsIn: ({ currency }: { currency: string | number }) => `Totalet në ${currency}`,
  },
})
