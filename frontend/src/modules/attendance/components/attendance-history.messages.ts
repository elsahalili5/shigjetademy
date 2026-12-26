import { defineMessages } from '#/lib/i18n'

export const attendanceHistoryMessages = defineMessages({
  en: {
    attendanceHistory: "attendance history",
    noAttendanceTakenYet: "No attendance taken yet",
    sessionsYouMarkWill: "Sessions you mark will show up here.",
    attendanceHistory2: "Attendance history",
    markedOf: ({ marked, total }: { marked: number; total: number }) => `${marked}/${total} marked`,
  },
  sq: {
    attendanceHistory: "historiku i prezencës",
    noAttendanceTakenYet: "Ende nuk është marrë prezenca",
    sessionsYouMarkWill: "Orët që shënoni do të shfaqen këtu.",
    attendanceHistory2: "Historiku i prezencës",
    markedOf: ({ marked, total }: { marked: number; total: number }) => `${marked}/${total} të shënuar`,
  },
})
