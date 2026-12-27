import { defineMessages } from '#/lib/i18n'

export const platformPageMessages = defineMessages({
  en: {
    openLiveDemo: 'Open the live demo',
    liveDemoNote: 'A real sample school · No account needed · Ready in seconds',
    pageTitle: "Platform · Shigjetademy",
    intro: "Enrolment, timetables, attendance, fees, grades and messages share the same students and the same classes, so every step feeds the next.",
    modulesTitle: "Every module in the dashboard.",
    modulesIntro: "This is the sidebar your team will work from. Pick a module to see what it does, or open its page for the full picture.",
    tablist: "Dashboard modules",
    dashboard: "Dashboard",
    usedBy: "Used by",
    worksWith: "Works with",
    titleStart: 'One platform for the',
    titleEnd: 'whole term.',
    open: (name: string) => `Open ${name}`,
  },
  sq: {
    openLiveDemo: 'Hapni demon live',
    liveDemoNote: 'Një shkollë e vërtetë shembull · Pa llogari · Gati për pak sekonda',
    pageTitle: "Platforma · Shigjetademy",
    intro: "Regjistrimi, oraret, prezenca, pagesat, notat dhe mesazhet ndajnë të njëjtët nxënës dhe të njëjtat klasa, që çdo hap të ushqejë tjetrin.",
    modulesTitle: "Çdo modul në panel.",
    modulesIntro: "Ky është menyja anësore nga e cila do të punojë ekipi juaj. Zgjidhni një modul për të parë çfarë bën, ose hapni faqen e tij për pamjen e plotë.",
    tablist: "Modulet e panelit",
    dashboard: "Paneli",
    usedBy: "Përdoret nga",
    worksWith: "Punon me",
    titleStart: 'Një platformë për',
    titleEnd: 'gjithë semestrin.',
    open: (name: string) => `Hap: ${name}`,
  },
})
