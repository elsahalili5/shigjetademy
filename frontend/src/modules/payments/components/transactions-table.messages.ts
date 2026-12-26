import { defineMessages } from '#/lib/i18n'

export const transactionsTableMessages = defineMessages({
  en: {
    transactions: "Transactions",
    when: "When",
    institution: "Institution",
    student: "Student",
    for: "For",
    amount: "Amount",
    fee: "Fee",
    net: "Net",
    refund: "Refund",
    paidBy: (name: string) => `Paid by ${name}`,
  },
  sq: {
    transactions: "Transaksionet",
    when: "Kur",
    institution: "Institucioni",
    student: "Nxënësi",
    for: "Për",
    amount: "Shuma",
    fee: "Tarifa",
    net: "Neto",
    refund: "Rimburso",
    paidBy: (name: string) => `Paguar nga ${name}`,
  },
})
