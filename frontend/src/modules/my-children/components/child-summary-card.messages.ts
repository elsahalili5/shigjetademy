import { defineMessages } from '#/lib/i18n'

export const childSummaryCardMessages = defineMessages({
  en: {
    tryAgain: "Try again",
    today: "Today",
    nothingPlannedToday: "Nothing planned today.",
    dueSoon: "Due soon",
    nothingWaitingToBe: "Nothing waiting to be handed in.",
    nextTest: "Next test",
    loadingThisChildS: "Loading this child’s week",
    couldntLoad: 'We couldn’t load this child’s week.',
    dueLower: 'due',
    overdueCount: (count: number) => `${count} overdue`,
    toDoCount: (count: number) => `${count} to do`,
  },
  sq: {
    tryAgain: "Provo përsëri",
    today: "Sot",
    nothingPlannedToday: "Asgjë e planifikuar sot.",
    dueSoon: "Me afat së shpejti",
    nothingWaitingToBe: "Asgjë në pritje për t’u dorëzuar.",
    nextTest: "Testi i radhës",
    loadingThisChildS: "Duke ngarkuar javën e këtij fëmije",
    couldntLoad: 'Nuk mundëm ta ngarkonim javën e këtij fëmije.',
    dueLower: 'afati',
    overdueCount: (count: number) => `${count} me vonesë`,
    toDoCount: (count: number) => `${count} për të bërë`,
  },
})
