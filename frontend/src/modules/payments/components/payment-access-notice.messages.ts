import { defineMessages } from '#/lib/i18n'

export const paymentAccessNoticeMessages = defineMessages({
  en: {
    overdue: (amount: string) => `${amount} is overdue`,
    since: (day: string) => ` since ${day}`,
    graceStays: (days: number) => `. Learning access stays open for ${days} days after the due date`,
    pausesOn: (day: string) => `, and pauses on ${day} if it is still unpaid`,
    paused: 'Learning access is paused',
    pausedBecause: (days: number) => ` because a payment has been overdue for more than ${days} days. Outstanding: `,
    payBelow: '. Pay below and access comes back as soon as the payment is confirmed.',
    pleasePay: '. Please pay it when you can.',
  },
  sq: {
    overdue: (amount: string) => `${amount} janë me vonesë`,
    since: (day: string) => ` që nga ${day}`,
    graceStays: (days: number) => `. Qasja në mësim mbetet e hapur për ${days} ditë pas afatit`,
    pausesOn: (day: string) => `, dhe pezullohet më ${day} nëse ende nuk është paguar`,
    paused: 'Qasja në mësim është pezulluar',
    pausedBecause: (days: number) => ` sepse një pagesë është me vonesë për më shumë se ${days} ditë. Detyrimi: `,
    payBelow: '. Paguani më poshtë dhe qasja kthehet sapo pagesa të konfirmohet.',
    pleasePay: '. Ju lutemi paguajeni kur të mundeni.',
  },
})
