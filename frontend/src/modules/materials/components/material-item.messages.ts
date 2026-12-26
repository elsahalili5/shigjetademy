import { defineMessages } from '#/lib/i18n'

export const materialItemMessages = defineMessages({
  en: {
    removeThisMaterialAnd: "Remove this material and its file?",
    removeThisMaterial: "Remove this material?",
    remove: "Remove",
    editMaterial: "Edit material",
    removeMaterial: "Remove material",
    openLink: "Open link",
    downloading: "Downloading…",
    download: "Download",
    removeTitle: ({ title }: { title: string | number }) => `Remove ${title}`,
    actionsFor: ({ title }: { title: string | number }) => `Actions for ${title}`,
    downloadName: ({ name }: { name: string | number }) => `Download ${name}`,
    newTab: '(opens in a new tab)',
  },
  sq: {
    removeThisMaterialAnd: "Ta heq këtë material dhe skedarin e tij?",
    removeThisMaterial: "Ta heq këtë material?",
    remove: "Hiq",
    editMaterial: "Ndrysho materialin",
    removeMaterial: "Hiq materialin",
    openLink: "Hap lidhjen",
    downloading: "Duke shkarkuar…",
    download: "Shkarko",
    removeTitle: ({ title }: { title: string | number }) => `Hiq ${title}`,
    actionsFor: ({ title }: { title: string | number }) => `Veprimet për ${title}`,
    downloadName: ({ name }: { name: string | number }) => `Shkarko ${name}`,
    newTab: '(hapet në një skedë të re)',
  },
})
