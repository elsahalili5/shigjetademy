import { defineMessages } from '#/lib/i18n'

export const myNotesPageMessages = defineMessages({
  en: {
    notes: "Notes",
    notesFromTeachers: "Notes from teachers",
    yourNotes: "your notes",
    noNotesYet: "No notes yet",
    whenATeacherWrites: "When a teacher writes to you about your child, it shows up here.",
    about: (name: string) => `About ${name}`,
  },
  sq: {
    notes: "Shënimet",
    notesFromTeachers: "Shënime nga mësuesit",
    yourNotes: "shënimet tuaja",
    noNotesYet: "Ende pa shënime",
    whenATeacherWrites: "Kur një mësues ju shkruan për fëmijën tuaj, shfaqet këtu.",
    about: (name: string) => `Për ${name}`,
  },
})
