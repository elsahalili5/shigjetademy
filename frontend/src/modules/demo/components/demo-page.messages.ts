import { defineMessages } from '#/lib/i18n'

export const demoPageMessages = defineMessages({
  en: {
    pageTitle: 'Live demo · Shigjetademy',
    titleStart: 'Try the',
    titleEnd: 'live demo',
    intro: 'Open a sample school’s dashboard and click through everything. Pick who you want to be. No account needed.',
    rolesTitle: 'Who do you want to be?',
    open: 'Open the demo',
    opening: 'Opening…',
    readOnly: 'Everything works except saving: changes are switched off, so the demo stays the same for everyone.',
    signedInNote: (name: string) => `You’re signed in as ${name}. Opening the demo signs you out first.`,
    roles: {
      owner: { name: 'School owner', text: 'Run the school: students, timetables, payments and reports.' },
      lecturer: { name: 'Lecturer', text: 'Take registers, set assignments and tests, and mark them.' },
      student: { name: 'Student', text: 'See the timetable, hand in work, take tests and follow grades.' },
      guardian: { name: 'Parent', text: 'Follow a child’s attendance, grades and payments.' },
    },
  },
  sq: {
    pageTitle: 'Demo live · Shigjetademy',
    titleStart: 'Provoni',
    titleEnd: 'demon live',
    intro: 'Hapni panelin e një shkolle shembull dhe klikoni nëpër gjithçka. Zgjidhni kush doni të jeni. Pa nevojë për llogari.',
    rolesTitle: 'Kush doni të jeni?',
    open: 'Hapni demon',
    opening: 'Po hapet…',
    readOnly: 'Gjithçka funksionon përveç ruajtjes: ndryshimet janë të çaktivizuara, që demo të mbetet e njëjtë për të gjithë.',
    signedInNote: (name: string) => `Jeni të kyçur si ${name}. Hapja e demos ju nxjerr fillimisht nga llogaria.`,
    roles: {
      owner: { name: 'Pronari i shkollës', text: 'Drejtoni shkollën: nxënësit, oraret, pagesat dhe raportet.' },
      lecturer: { name: 'Ligjërues', text: 'Merrni regjistrat, caktoni detyra e teste dhe vlerësojini.' },
      student: { name: 'Nxënës', text: 'Shihni orarin, dorëzoni punë, bëni teste dhe ndiqni notat.' },
      guardian: { name: 'Prind', text: 'Ndiqni prezencën, notat dhe pagesat e fëmijës.' },
    },
  },
})
