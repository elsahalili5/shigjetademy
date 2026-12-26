import { defineMessages } from '#/lib/i18n'

export const lessonsPageMessages = defineMessages({
  en: {
    lessons: "Lessons",
    planASessionS: "Plan a session’s topic ahead, and record what it covered.",
    session: "Session",
    date: "Date",
    noLessonsOnThis: "No lessons on this day",
    pickAnotherDateTo: "Pick another date to plan a session.",
    group: "Group",
    chooseAGroup: "Choose a group",
    rescheduledFrom: (slot: string) => ` · Rescheduled from ${slot}`,
  },
  sq: {
    lessons: "Orët mësimore",
    planASessionS: "Planifikoni temën e një ore më parë dhe shënoni çfarë mbuloi.",
    session: "Ora",
    date: "Data",
    noLessonsOnThis: "Asnjë orë në këtë ditë",
    pickAnotherDateTo: "Zgjidhni një datë tjetër për të planifikuar një orë.",
    group: "Grupi",
    chooseAGroup: "Zgjidhni një grup",
    rescheduledFrom: (slot: string) => ` · Zhvendosur nga ${slot}`,
  },
})
