import { defineMessages } from '#/lib/i18n'

export const gradesPageMessages = defineMessages({
  en: {
    grades: "Grades",
    subtitle: ({ organization, isStudent }: { organization: string; isStudent: boolean }) => `${organization} · ${isStudent ? 'your marks in each group' : 'marks for your groups'}`,
  },
  sq: {
    grades: "Notat",
    subtitle: ({ organization, isStudent }: { organization: string; isStudent: boolean }) => `${organization} · ${isStudent ? 'notat tuaja në çdo grup' : 'notat për grupet tuaja'}`,
  },
})
