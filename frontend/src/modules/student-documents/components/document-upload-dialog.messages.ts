import { defineMessages } from '#/lib/i18n'

export const documentUploadDialogMessages = defineMessages({
  en: {
    uploadDocument: "Upload document",
    file: "File",
    upload: "Upload",
    hint: (forWhom: string) => `For ${forWhom}. PDF, image or Word, up to 10 MB.`,
  },
  sq: {
    uploadDocument: "Ngarko dokument",
    file: "Skedari",
    upload: "Ngarko",
    hint: (forWhom: string) => `Për ${forWhom}. PDF, imazh ose Word, deri në 10 MB.`,
  },
})
