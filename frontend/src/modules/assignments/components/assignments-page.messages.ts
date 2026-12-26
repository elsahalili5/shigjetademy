import { defineMessages } from '#/lib/i18n'

export const assignmentsPageMessages = defineMessages({
  en: {
    assignments: "Assignments",
    subtitle: ({ organization, isStudent }: { organization: string; isStudent: boolean }) => `${organization} · ${isStudent ? 'homework for your groups' : 'homework you set for your groups'}`,
  },
  sq: {
    assignments: "Detyrat",
    subtitle: ({ organization, isStudent }: { organization: string; isStudent: boolean }) => `${organization} · ${isStudent ? 'detyrat për grupet tuaja' : 'detyrat që caktoni për grupet tuaja'}`,
  },
})
