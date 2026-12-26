import { defineMessages } from '#/lib/i18n'

export const attendancePageMessages = defineMessages({
  en: {
    attendance: "Attendance",
    takeTheRegisterFor: "Take the register for a group’s lesson.",
    lesson: "Lesson",
    date: "Date",
    attendanceHistory: "Attendance history",
    noLessonsOnThis: "No lessons on this day",
    pickAnotherDateTo: "Pick another date to take a register.",
    group: "Group",
    chooseAGroup: "Choose a group",
    rescheduledFrom: (slot: string) => ` · Rescheduled from ${slot}`,
  },
  sq: {
    attendance: "Prezenca",
    takeTheRegisterFor: "Merrni regjistrin për orën e një grupi.",
    lesson: "Ora",
    date: "Data",
    attendanceHistory: "Historiku i prezencës",
    noLessonsOnThis: "Asnjë orë në këtë ditë",
    pickAnotherDateTo: "Zgjidhni një datë tjetër për të marrë regjistrin.",
    group: "Grupi",
    chooseAGroup: "Zgjidhni një grup",
    rescheduledFrom: (slot: string) => ` · Zhvendosur nga ${slot}`,
  },
})
