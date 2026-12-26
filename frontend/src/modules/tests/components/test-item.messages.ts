import { defineMessages } from '#/lib/i18n'

export const testItemMessages = defineMessages({
  en: {
    removeThisTestAnd: "Remove this test and its results?",
    remove: "Remove",
    editTest: "Edit test",
    removeTest: "Remove test",
    removeTitle: ({ title }: { title: string | number }) => `Remove ${title}`,
    actionsFor: ({ title }: { title: string | number }) => `Actions for ${title}`,
  },
  sq: {
    removeThisTestAnd: "Ta heq këtë test dhe rezultatet e tij?",
    remove: "Hiq",
    editTest: "Ndrysho testin",
    removeTest: "Hiq testin",
    removeTitle: ({ title }: { title: string | number }) => `Hiq ${title}`,
    actionsFor: ({ title }: { title: string | number }) => `Veprimet për ${title}`,
  },
})
