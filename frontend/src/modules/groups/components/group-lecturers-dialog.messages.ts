import { defineMessages } from '#/lib/i18n'

export const groupLecturersDialogMessages = defineMessages({
  en: {
    lecturers: "Lecturers",
    whoTeachesThisGroup: "Who teaches this group, and who covers it.",
    lecturersOf: ({ name }: { name: string | number }) => `Lecturers of ${name}`,
  },
  sq: {
    lecturers: "Ligjëruesit",
    whoTeachesThisGroup: "Kush e jep këtë grup, dhe kush e zëvendëson.",
    lecturersOf: ({ name }: { name: string | number }) => `Ligjëruesit e ${name}`,
  },
})
