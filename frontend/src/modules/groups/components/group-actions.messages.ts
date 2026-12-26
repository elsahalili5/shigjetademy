import { defineMessages } from '#/lib/i18n'

export const groupActionsMessages = defineMessages({
  en: {
    edit: "Edit",
    lecturers: "Lecturers",
    restore: 'Restore',
    archive: 'Archive',
    backToActive: 'Back to the active list?',
    staysOnRecord: 'It stays on record.',
    actionsFor: ({ name }: { name: string | number }) => `Actions for ${name}`,
    editName: ({ name }: { name: string | number }) => `Edit ${name}`,
    lecturersOf: ({ name }: { name: string | number }) => `Lecturers of ${name}`,
  },
  sq: {
    edit: "Ndrysho",
    lecturers: "Ligjëruesit",
    restore: 'Rikthe',
    archive: 'Arkivo',
    backToActive: 'Ta kthej në listën aktive?',
    staysOnRecord: 'Mbetet në arkiv.',
    actionsFor: ({ name }: { name: string | number }) => `Veprimet për ${name}`,
    editName: ({ name }: { name: string | number }) => `Ndrysho ${name}`,
    lecturersOf: ({ name }: { name: string | number }) => `Ligjëruesit e ${name}`,
  },
})
