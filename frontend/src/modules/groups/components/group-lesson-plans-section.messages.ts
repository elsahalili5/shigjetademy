import { defineMessages } from '#/lib/i18n'

export const groupLessonPlansSectionMessages = defineMessages({
  en: {
    lessons: "Lessons",
    lessonPlans: "lesson plans",
    noLessonPlansYet: "No lesson plans yet",
    topicsAndCoveredNotes: "Topics and covered notes show here once a session is planned.",
    upcoming: "Upcoming",
    past: "Past",
    none: "None.",
    noTopicYet: "No topic yet",
    nothingRecordedYet: "Nothing recorded yet",
    rescheduledFrom: (slot: string) => `Rescheduled from ${slot}`,
  },
  sq: {
    lessons: "Orët mësimore",
    lessonPlans: "planet e mësimit",
    noLessonPlansYet: "Ende pa plane mësimi",
    topicsAndCoveredNotes: "Temat dhe shënimet e mbuluara shfaqen këtu sapo të planifikohet një orë.",
    upcoming: "Në vijim",
    past: "Të kaluara",
    none: "Asnjë.",
    noTopicYet: "Ende pa temë",
    nothingRecordedYet: "Ende asgjë e shënuar",
    rescheduledFrom: (slot: string) => `Zhvendosur nga ${slot}`,
  },
})
