import { defineMessages } from '#/lib/i18n'

export const documentItemMessages = defineMessages({
  en: {
    fromFamily: "From family",
    remove2: "Remove",
    download: (name: string) => `Download ${name}`,
    edit: (name: string) => `Edit ${name}`,
    remove: (name: string) => `Remove ${name}`,
    removeDocument: 'Remove this document and its file?',
  },
  sq: {
    fromFamily: "Nga familja",
    remove2: "Hiq",
    download: (name: string) => `Shkarko ${name}`,
    edit: (name: string) => `Ndrysho ${name}`,
    remove: (name: string) => `Hiq ${name}`,
    removeDocument: 'Ta heq këtë dokument dhe skedarin e tij?',
  },
})
