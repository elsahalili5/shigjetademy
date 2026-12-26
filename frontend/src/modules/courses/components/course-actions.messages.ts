import { defineMessages } from '#/lib/i18n'

export const courseActionsMessages = defineMessages({
  en: {
    edit: "Edit",
    restore: 'Restore',
    archive: 'Archive',
    groupsStay: 'Its groups stay archived.',
    groupsArchived: 'Its active groups are archived too.',
    actionsFor: ({ name }: { name: string | number }) => `Actions for ${name}`,
    editName: ({ name }: { name: string | number }) => `Edit ${name}`,
  },
  sq: {
    edit: "Ndrysho",
    restore: 'Rikthe',
    archive: 'Arkivo',
    groupsStay: 'Grupet e tij mbeten të arkivuara.',
    groupsArchived: 'Arkivohen edhe grupet e tij aktive.',
    actionsFor: ({ name }: { name: string | number }) => `Veprimet për ${name}`,
    editName: ({ name }: { name: string | number }) => `Ndrysho ${name}`,
  },
})
