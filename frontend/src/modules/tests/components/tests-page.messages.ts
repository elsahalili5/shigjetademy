import { defineMessages } from '#/lib/i18n'

export const testsPageMessages = defineMessages({
  en: {
    tests: "Tests",
    subtitle: ({ organization, isStudent }: { organization: string; isStudent: boolean }) => `${organization} · ${isStudent ? 'tests in your groups' : 'tests you set for your groups'}`,
  },
  sq: {
    tests: "Testet",
    subtitle: ({ organization, isStudent }: { organization: string; isStudent: boolean }) => `${organization} · ${isStudent ? 'testet në grupet tuaja' : 'testet që caktoni për grupet tuaja'}`,
  },
})
