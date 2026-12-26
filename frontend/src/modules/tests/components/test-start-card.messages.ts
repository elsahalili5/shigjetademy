import { defineMessages } from '#/lib/i18n'

export const testStartCardMessages = defineMessages({
  en: {
    thisTestHasClosed: "This test has closed.",
    thisTestHasNo: "This test has no questions yet.",
    youHaveUntilThe: "You have until the test closes.",
    theClockKeepsRunning: "The clock keeps running if you leave the page. Your answers save as you go.",
    youGetOneTry: "You get one try. Once you submit, your answers can’t change.",
    starting: "Starting…",
    startTest: "Start test",
    opens: (when: string) => `This test opens ${when}. Start shows here then.`,
    youHave: ({ limit }: { limit: string | number }) => `You have ${limit} once you start, or until the test closes if that comes first.`,
  },
  sq: {
    thisTestHasClosed: "Ky test është mbyllur.",
    thisTestHasNo: "Ky test ende nuk ka pyetje.",
    youHaveUntilThe: "Keni kohë deri sa të mbyllet testi.",
    theClockKeepsRunning: "Ora vazhdon edhe nëse largoheni nga faqja. Përgjigjet ruhen ndërsa ecni.",
    youGetOneTry: "Keni një provë. Pasi ta dorëzoni, përgjigjet nuk mund të ndryshojnë.",
    starting: "Duke nisur…",
    startTest: "Nis testin",
    opens: (when: string) => `Ky test hapet ${when}. Butoni Nis shfaqet këtu atëherë.`,
    youHave: ({ limit }: { limit: string | number }) => `Keni ${limit} pasi ta nisni, ose deri sa të mbyllet testi nëse kjo vjen më parë.`,
  },
})
