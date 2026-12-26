import { defineMessages } from '#/lib/i18n'

export const assignmentFileDownloadMessages = defineMessages({
  en: {
    downloading: "Downloading…",
    download: "Download",
    downloadName: ({ name }: { name: string | number }) => `Download ${name}`,
  },
  sq: {
    downloading: "Duke shkarkuar…",
    download: "Shkarko",
    downloadName: ({ name }: { name: string | number }) => `Shkarko ${name}`,
  },
})
