import { defineMessages } from '#/lib/i18n'

export const groupLecturersContentMessages = defineMessages({
  en: {
    permanentLecturers: "Permanent lecturers",
    noLecturerSoFar: "No lecturer so far.",
    substitutions: "Substitutions",
    noSubstitutionsYet: "No substitutions yet.",
    cancelled: " · Cancelled",
    itEndsYesterdayThe: "It ends yesterday; the days covered stay.",
    itStaysOnRecord: "It stays on record.",
    cancelSubstitution: "Cancel substitution",
    edit: "Edit",
    cancel: "Cancel",
    fromDay: ({ day }: { day: string | number }) => `From ${day}`,
    cancelBy: ({ name }: { name: string | number }) => `Cancel the substitution by ${name}`,
    editBy: ({ name }: { name: string | number }) => `Edit the substitution by ${name}`,
  },
  sq: {
    permanentLecturers: "Ligjëruesit e përhershëm",
    noLecturerSoFar: "Asnjë ligjërues deri tani.",
    substitutions: "Zëvendësimet",
    noSubstitutionsYet: "Ende pa zëvendësime.",
    cancelled: " · Anuluar",
    itEndsYesterdayThe: "Mbaron dje; ditët e mbuluara mbeten.",
    itStaysOnRecord: "Mbetet në arkiv.",
    cancelSubstitution: "Anulo zëvendësimin",
    edit: "Ndrysho",
    cancel: "Anulo",
    fromDay: ({ day }: { day: string | number }) => `Nga ${day}`,
    cancelBy: ({ name }: { name: string | number }) => `Anulo zëvendësimin nga ${name}`,
    editBy: ({ name }: { name: string | number }) => `Ndrysho zëvendësimin nga ${name}`,
  },
})
