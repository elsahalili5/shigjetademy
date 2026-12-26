import { defineMessages } from '#/lib/i18n'

export const organizationDeactivatedMessages = defineMessages({
  en: {
    thisOrganizationIsDeactivated: "This organization is deactivated",
    openOrganizationSettings: "Open organization settings",
    body: (name: string) => `You deactivated ${name}, so nobody in it can use Shigjetademy. Its data is safe, and you can reactivate it at any time.`,
  },
  sq: {
    thisOrganizationIsDeactivated: "Kjo organizatë është çaktivizuar",
    openOrganizationSettings: "Hap cilësimet e organizatës",
    body: (name: string) => `E çaktivizuat ${name}, prandaj askush në të nuk mund ta përdorë Shigjetademy. Të dhënat e saj janë të sigurta dhe mund ta riaktivizoni në çdo kohë.`,
  },
})
