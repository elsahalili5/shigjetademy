import { defineMessages } from '#/lib/i18n'

export const myInvoicesMessages = defineMessages({
  en: {
    noPaymentsYet: "No payments yet.",
    invoicesForCoursesThat: "Invoices for courses that cost money show here.",
    toPay: "To pay",
    nothingToPayRight: "Nothing to pay right now.",
    history: "History",
    noPaymentsMadeYet: "No payments made yet.",
    credit: 'Credit',
    creditTitle: (amount: string) => `${amount} credit`,
    creditText: 'Left from a course you moved away from. It pays your next invoices for any of your courses automatically.',
  },
  sq: {
    noPaymentsYet: "Ende pa pagesa.",
    invoicesForCoursesThat: "Faturat për kurset me pagesë shfaqen këtu.",
    toPay: "Për të paguar",
    nothingToPayRight: "Asgjë për të paguar tani.",
    history: "Historiku",
    noPaymentsMadeYet: "Ende pa pagesa të bëra.",
    credit: 'Kredia',
    creditTitle: (amount: string) => `${amount} kredi`,
    creditText: 'Mbetur nga një kurs nga i cili u larguat. Paguan automatikisht faturat tuaja të ardhshme për cilindo nga kurset tuaja.',
  },
})
