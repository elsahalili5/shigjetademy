import { defineMessages } from '#/lib/i18n'

export const materialFormDialogMessages = defineMessages({
  en: {
    addMaterial: "Add material",
    sharedWith: ({ space }: { space: string | number }) => `Shared with ${space}.`,
  },
  sq: {
    addMaterial: "Shto material",
    sharedWith: ({ space }: { space: string | number }) => `Ndarë me ${space}.`,
  },
})
