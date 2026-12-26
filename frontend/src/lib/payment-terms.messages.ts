import { defineMessages } from '#/lib/i18n'

export const paymentTermsMessages = defineMessages({
  en: {
    free: 'Free',
    noPayment: 'No payment is required.',
    once: (amount: string) => `${amount} once`,
    paidOnce: 'Paid once for the whole course.',
    perMonth: (amount: string) => `${amount} per month`,
    invoicedMonthly: 'Invoiced each month while the student is enrolled.',
    perYear: (amount: string) => `${amount} per year`,
    invoicedYearly: 'Invoiced each year while the student is enrolled.',
    installments: ({ count, total }: { count: number; total: string }) => `${count === 1 ? '1 installment' : `${count} installments`} · ${total} in total`,
    due: (days: number) => (days === 0 ? 'at enrolment' : days === 1 ? '1 day after enrolment' : `${days} days after enrolment`),
  },
  sq: {
    free: 'Falas',
    noPayment: 'Nuk kërkohet pagesë.',
    once: (amount: string) => `${amount} një herë`,
    paidOnce: 'Paguhet një herë për gjithë kursin.',
    perMonth: (amount: string) => `${amount} në muaj`,
    invoicedMonthly: 'Faturohet çdo muaj sa kohë që nxënësi është i regjistruar.',
    perYear: (amount: string) => `${amount} në vit`,
    invoicedYearly: 'Faturohet çdo vit sa kohë që nxënësi është i regjistruar.',
    installments: ({ count, total }: { count: number; total: string }) => `${count === 1 ? '1 këst' : `${count} këste`} · ${total} gjithsej`,
    due: (days: number) => (days === 0 ? 'në regjistrim' : days === 1 ? '1 ditë pas regjistrimit' : `${days} ditë pas regjistrimit`),
  },
})
