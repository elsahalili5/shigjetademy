import { defineMessages } from '#/lib/i18n'

export const organizationSuspendedMessages = defineMessages({
  en: {
    thisOrganizationIsSuspended: "This organization is suspended",
    body: (name: string) => `${name} can’t use Shigjetademy right now. Your data is safe and comes back as soon as the organization is reactivated.`,
    questions: 'Questions? Write to',
  },
  sq: {
    thisOrganizationIsSuspended: "Kjo organizatë është pezulluar",
    body: (name: string) => `${name} nuk mund ta përdorë Shigjetademy tani. Të dhënat tuaja janë të sigurta dhe kthehen sapo organizata të riaktivizohet.`,
    questions: 'Pyetje? Shkruani te',
  },
})
