import { defineMessages } from '#/lib/i18n'

export const groupReschedulesSectionMessages = defineMessages({
  en: {
    rescheduledLessons: "Rescheduled lessons",
    rescheduleALesson: "Reschedule a lesson",
    rescheduledLessons2: "rescheduled lessons",
    noRescheduledLessons: "No rescheduled lessons",
    lessonsMovedToAnother: "Lessons moved to another date or time show here.",
    upcoming: "Upcoming",
    past: "Past",
    none: "None.",
    theLessonGoesBack: "The lesson goes back to its own slot.",
    cancelMove: "Cancel move",
    movedTo: (slot: string) => `Moved to ${slot}`,
    cancelMoveOf: ({ times }: { times: string | number }) => `Cancel the move of ${times}`,
  },
  sq: {
    rescheduledLessons: "Orët e zhvendosura",
    rescheduleALesson: "Zhvendosni një orë",
    rescheduledLessons2: "orët e zhvendosura",
    noRescheduledLessons: "Asnjë orë e zhvendosur",
    lessonsMovedToAnother: "Orët e zhvendosura në një datë ose orë tjetër shfaqen këtu.",
    upcoming: "Në vijim",
    past: "Të kaluara",
    none: "Asnjë.",
    theLessonGoesBack: "Ora kthehet në vendin e saj.",
    cancelMove: "Anulo zhvendosjen",
    movedTo: (slot: string) => `Zhvendosur në ${slot}`,
    cancelMoveOf: ({ times }: { times: string | number }) => `Anulo zhvendosjen e ${times}`,
  },
})
