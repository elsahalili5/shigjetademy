import { defineMessages } from '#/lib/i18n'

export const parentNoteThreadMessages = defineMessages({
  en: {
    conversation: "Conversation",
    back: "Back",
    parentsAndGuardians: "Parents and guardians",
    notesSent: "Notes sent",
    noNotesYet: "No notes yet",
    writeANoteFirst: "Write a note first.",
    writeANote: "Write a note…",
    send: "Send",
    firstNote: (name: string) => `Your first note to ${name}’s parents starts the conversation.`,
    noteTo: (name: string) => `Note to ${name}’s parents`,
  },
  sq: {
    conversation: "Biseda",
    back: "Kthehu",
    parentsAndGuardians: "Prindërit dhe kujdestarët",
    notesSent: "Shënimet e dërguara",
    noNotesYet: "Ende pa shënime",
    writeANoteFirst: "Shkruani fillimisht një shënim.",
    writeANote: "Shkruani një shënim…",
    send: "Dërgo",
    firstNote: (name: string) => `Shënimi juaj i parë për prindërit e ${name} e nis bisedën.`,
    noteTo: (name: string) => `Shënim për prindërit e ${name}`,
  },
})
