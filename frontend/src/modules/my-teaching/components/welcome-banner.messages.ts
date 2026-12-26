import { defineMessages } from '#/lib/i18n'

export const welcomeBannerMessages = defineMessages({
  en: {
    welcome: "Welcome",
    today: "Today",
    openTheCalendar: "Open the calendar",
    itSTheWeekend: "It’s the weekend, enjoy it!",
    todayIsHoliday: ({ name }: { name: string | number }) => `Today is ${name}, enjoy your time off!`,
    termWeek: ({ name, week }: { name: string | number; week: string | number }) => `${name}, week ${week}`,
    startsOn: ({ name, day }: { name: string | number; day: string | number }) => `${name} starts on ${day}`,
    roleLecturer: 'Lecturer',
  },
  sq: {
    welcome: "Mirë se erdhe",
    today: "Sot",
    openTheCalendar: "Hap kalendarin",
    itSTheWeekend: "Është fundjavë, shijojeni!",
    todayIsHoliday: ({ name }: { name: string | number }) => `Sot është ${name}, shijoni pushimin!`,
    termWeek: ({ name, week }: { name: string | number; week: string | number }) => `${name}, java ${week}`,
    startsOn: ({ name, day }: { name: string | number; day: string | number }) => `${name} fillon më ${day}`,
    roleLecturer: 'Ligjërues',
  },
})
