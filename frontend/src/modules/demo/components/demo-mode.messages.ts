import { defineMessages } from '#/lib/i18n'

export const demoModeMessages = defineMessages({
  en: {
    bar: (role: string) => `You’re in the demo school as ${role}. Look around freely: changes are switched off.`,
    barShort: 'Demo school',
    switchRole: 'Switch role',
    createAccount: 'Create your account',
    noticeTitle: 'This is the demo school',
    noticeText: 'Changes are switched off here, so the demo stays the same for everyone who visits.',
    noticeCta: 'Create your account to do this for your own school. It takes a minute.',
    keepExploring: 'Keep exploring',
    roles: { OWNER: 'the owner', ADMIN: 'a school admin', LECTURER: 'a lecturer', STUDENT: 'a student', GUARDIAN: 'a parent' },
  },
  sq: {
    bar: (role: string) => `Jeni në shkollën demo si ${role}. Shikoni lirisht: ndryshimet janë të çaktivizuara.`,
    barShort: 'Shkolla demo',
    switchRole: 'Ndërroni rolin',
    createAccount: 'Krijoni llogarinë tuaj',
    noticeTitle: 'Kjo është shkolla demo',
    noticeText: 'Ndryshimet janë të çaktivizuara këtu, që demo të mbetet e njëjtë për këdo që e viziton.',
    noticeCta: 'Krijoni llogarinë tuaj për ta bërë këtë në shkollën tuaj. Zgjat një minutë.',
    keepExploring: 'Vazhdoni të shikoni',
    roles: { OWNER: 'pronar', ADMIN: 'administrator shkolle', LECTURER: 'ligjërues', STUDENT: 'nxënës', GUARDIAN: 'prind' },
  },
})
