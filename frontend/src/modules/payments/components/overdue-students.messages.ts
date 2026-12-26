import { defineMessages } from '#/lib/i18n'

export const overdueStudentsMessages = defineMessages({
  en: {
    overdueStudents: "overdue students",
    noOverduePayments: "No overdue payments.",
    everyoneIsPaidUp: "Everyone is paid up to date.",
    overdueStudents2: "Overdue students",
    publicNote: 'As a public school, nobody’s access is ever paused over unpaid fees. These students have invoices past their due date.',
    graceNote: (days: number) => `A student keeps access for ${days} days after an invoice falls due. After that their access is paused until it is paid, and comes back on its own once it is.`,
    overdueSince: (day: string) => `Overdue since ${day}`,
    pausedSince: (day: string) => `Access paused since ${day}`,
    pausesOn: (day: string) => `Access pauses on ${day}`,
  },
  sq: {
    overdueStudents: "nxënësit me vonesë",
    noOverduePayments: "Asnjë pagesë me vonesë.",
    everyoneIsPaidUp: "Të gjithë kanë paguar në kohë.",
    overdueStudents2: "Nxënësit me vonesë",
    publicNote: 'Si shkollë publike, qasja e askujt nuk pezullohet kurrë për tarifa të papaguara. Këta nxënës kanë fatura që e kanë kaluar afatin.',
    graceNote: (days: number) => `Një nxënës e ruan qasjen për ${days} ditë pasi një faturë kalon afatin. Pas kësaj qasja pezullohet derisa të paguhet, dhe kthehet vetë sapo të paguhet.`,
    overdueSince: (day: string) => `Me vonesë që nga ${day}`,
    pausedSince: (day: string) => `Qasja e pezulluar që nga ${day}`,
    pausesOn: (day: string) => `Qasja pezullohet më ${day}`,
  },
})
