import { defineMessages } from '#/lib/i18n'

export const studentAccessSuspendedMessages = defineMessages({
  en: {
    yourAccessIsPaused: "Your access is paused",
    payNow: "Pay now",
    accessComesBackOn: "Access comes back on its own as soon as the payment is confirmed.",
    body: ({ organization, days }: { organization: string; days: number }) => `A payment to ${organization} has been overdue for more than ${days} days, so your learning pages are locked for now. Nothing is lost: your grades, work and attendance are all kept.`,
    outstanding: 'Outstanding:',
  },
  sq: {
    yourAccessIsPaused: "Qasja juaj është pezulluar",
    payNow: "Paguaj tani",
    accessComesBackOn: "Qasja kthehet vetë sapo pagesa të konfirmohet.",
    body: ({ organization, days }: { organization: string; days: number }) => `Një pagesë për ${organization} është me vonesë për më shumë se ${days} ditë, prandaj faqet tuaja mësimore janë të kyçura për momentin. Asgjë nuk humbet: notat, puna dhe prezenca juaj ruhen të gjitha.`,
    outstanding: 'Detyrimi:',
  },
})
