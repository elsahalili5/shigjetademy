import { defineMessages } from '#/lib/i18n'

export const coursePaymentSectionMessages = defineMessages({
  en: {
    paymentSettings: "Payment settings",
    paymentType: "Payment type",
    pricePerMonth: "Price per month",
    pricePerYear: "Price per year",
    price: "Price",
    currency: "Currency",
    installments: "Installments",
    daysAfterEnrolment: "Days after enrolment",
    addInstallment: "Add installment",
    installmentAmount: ({ number }: { number: string | number }) => `Installment ${number} amount`,
    removeInstallment: ({ number }: { number: string | number }) => `Remove installment ${number}`,
  },
  sq: {
    paymentSettings: "Cilësimet e pagesës",
    paymentType: "Lloji i pagesës",
    pricePerMonth: "Çmimi në muaj",
    pricePerYear: "Çmimi në vit",
    price: "Çmimi",
    currency: "Monedha",
    installments: "Këstet",
    daysAfterEnrolment: "Ditë pas regjistrimit",
    addInstallment: "Shto këst",
    installmentAmount: ({ number }: { number: string | number }) => `Shuma e këstit ${number}`,
    removeInstallment: ({ number }: { number: string | number }) => `Hiq këstin ${number}`,
  },
})
