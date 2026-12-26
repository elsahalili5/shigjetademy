import { defineMessages } from '#/lib/i18n'

export const assignmentItemMessages = defineMessages({
  en: {
    removeThisAssignmentAnd: "Remove this assignment and its hand-ins?",
    remove: "Remove",
    editAssignment: "Edit assignment",
    removeAssignment: "Remove assignment",
    removeTitle: ({ title }: { title: string | number }) => `Remove ${title}`,
    actionsFor: ({ title }: { title: string | number }) => `Actions for ${title}`,
    due: 'Due',
  },
  sq: {
    removeThisAssignmentAnd: "Ta heq këtë detyrë dhe dorëzimet e saj?",
    remove: "Hiq",
    editAssignment: "Ndrysho detyrën",
    removeAssignment: "Hiq detyrën",
    removeTitle: ({ title }: { title: string | number }) => `Hiq ${title}`,
    actionsFor: ({ title }: { title: string | number }) => `Veprimet për ${title}`,
    due: 'Afati',
  },
})
