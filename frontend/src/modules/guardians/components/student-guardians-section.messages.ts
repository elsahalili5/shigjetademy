import { defineMessages } from '#/lib/i18n'

export const studentGuardiansSectionMessages = defineMessages({
  en: {
    guardians: "Guardians",
    addGuardian: "Add guardian",
    noGuardiansYet: "No guardians yet.",
    addAParentOr: "Add a parent or guardian, then invite them to follow this student.",
    addAnEmailTo: "Add an email to invite them.",
    noEmailOrPhone: "No email or phone",
    addedName: ({ name }: { name: string | number }) => `Added ${name}.`,
    savedName: ({ name }: { name: string | number }) => `Saved ${name}.`,
    unlinkedFrom: ({ name, studentName }: { name: string | number; studentName: string | number }) => `Unlinked ${name} from ${studentName}.`,
  },
  sq: {
    guardians: "Kujdestarët",
    addGuardian: "Shto kujdestar",
    noGuardiansYet: "Ende pa kujdestarë.",
    addAParentOr: "Shtoni një prind ose kujdestar, pastaj ftojeni të ndjekë këtë nxënës.",
    addAnEmailTo: "Shtoni një email për ta ftuar.",
    noEmailOrPhone: "Pa email ose telefon",
    addedName: ({ name }: { name: string | number }) => `U shtua ${name}.`,
    savedName: ({ name }: { name: string | number }) => `U ruajt ${name}.`,
    unlinkedFrom: ({ name, studentName }: { name: string | number; studentName: string | number }) => `${name} u shkëput nga ${studentName}.`,
  },
})
