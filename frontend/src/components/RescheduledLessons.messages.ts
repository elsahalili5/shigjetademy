import { defineMessages } from '#/lib/i18n'

export const rescheduledLessonsMessages = defineMessages({
  en: {
    noLessonsMoved: "No lessons moved.",
    anotherLecturerTakesIt: "Another lecturer takes it on the new date.",
    youTakeThisLesson: "You take this lesson.",
    movedFrom: ({ from, to }: { from: string; to: string }) => `Moved from ${from} to ${to}`,
  },
  sq: {
    noLessonsMoved: "Asnjë orë e zhvendosur.",
    anotherLecturerTakesIt: "Një ligjërues tjetër e merr në datën e re.",
    youTakeThisLesson: "Këtë orë e merrni ju.",
    movedFrom: ({ from, to }: { from: string; to: string }) => `Zhvendosur nga ${from} në ${to}`,
  },
})
