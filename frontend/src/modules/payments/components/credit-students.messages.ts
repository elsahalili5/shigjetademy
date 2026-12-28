import { defineMessages } from '#/lib/i18n'

export const creditStudentsMessages = defineMessages({
  en: {
    studentsWithCredit: 'Students with credit',
    noCredit: 'No student has credit',
    noCreditHint: 'When a student moves to another course, what they paid can be kept as credit. It shows here until it’s spent or refunded.',
    explained: 'Credit pays the student’s next invoices for any of their courses automatically. Refund it to give it back to whoever paid, through the original payment.',
    refundCredit: 'Refund credit',
    refundCreditFor: (name: string) => `Refund the credit of ${name}`,
    refundQuestion: (amount: string) => `Refund ${amount}?`,
    refund: 'Refund',
    refunded: (amount: string) => `${amount} refunded.`,
    partlyRefunded: ({ refunded, kept }: { refunded: string; kept: string }) => `${refunded} refunded. The provider refused ${kept}, which stays as credit.`,
    couldNotRefund: 'We couldn’t refund this credit. Try again in a moment.',
  },
  sq: {
    studentsWithCredit: 'Nxënësit me kredi',
    noCredit: 'Asnjë nxënës nuk ka kredi',
    noCreditHint: 'Kur një nxënës kalon në një kurs tjetër, ajo që pagoi mund të mbahet si kredi. Shfaqet këtu derisa të shpenzohet ose të rimbursohet.',
    explained: 'Kredia paguan automatikisht faturat e ardhshme të nxënësit për cilindo nga kurset e tij. Rimbursojeni për t’ia kthyer atij që pagoi, përmes pagesës fillestare.',
    refundCredit: 'Rimburso kredinë',
    refundCreditFor: (name: string) => `Rimburso kredinë e ${name}`,
    refundQuestion: (amount: string) => `Të rimbursohen ${amount}?`,
    refund: 'Rimburso',
    refunded: (amount: string) => `${amount} u rimbursuan.`,
    partlyRefunded: ({ refunded, kept }: { refunded: string; kept: string }) => `${refunded} u rimbursuan. Ofruesi refuzoi ${kept}, që mbeten si kredi.`,
    couldNotRefund: 'Nuk mundëm ta rimbursonim këtë kredi. Provoni përsëri pas pak.',
  },
})
