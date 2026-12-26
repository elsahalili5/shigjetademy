import { defineMessages } from '#/lib/i18n'

export const guardianDialogMessages = defineMessages({
  en: {
    someoneWithTheSame: "Someone with the same email is linked as they are, not added twice.",
    firstName: "First name",
    lastName: "Last name",
    relationship: "Relationship",
    chooseHowTheyRe: "Choose how they’re related",
    anEmailIsNeeded: "An email is needed before you can invite them to log in.",
    cancel: "Cancel",
    saveChanges: "Save changes",
    addGuardian: "Add guardian",
    editGuardian: ({ name }: { name: string | number }) => `Edit ${name}`,
    addGuardianFor: ({ studentName }: { studentName: string | number }) => `Add a guardian for ${studentName}`,
    emailOptional: 'Email (optional)',
    phoneOptional: 'Phone (optional)',
  },
  sq: {
    someoneWithTheSame: "Dikush me të njëjtin email lidhet ashtu siç është, nuk shtohet dy herë.",
    firstName: "Emri",
    lastName: "Mbiemri",
    relationship: "Lidhja familjare",
    chooseHowTheyRe: "Zgjidhni lidhjen familjare",
    anEmailIsNeeded: "Nevojitet një email para se ta ftoni të hyjë.",
    cancel: "Anulo",
    saveChanges: "Ruaj ndryshimet",
    addGuardian: "Shto kujdestar",
    editGuardian: ({ name }: { name: string | number }) => `Ndrysho ${name}`,
    addGuardianFor: ({ studentName }: { studentName: string | number }) => `Shtoni një kujdestar për ${studentName}`,
    emailOptional: 'Email (opsional)',
    phoneOptional: 'Telefoni (opsional)',
  },
})
