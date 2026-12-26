import { defineMessages } from '#/lib/i18n'

export const organizationSwitcherMessages = defineMessages({
  en: {
    organizations: "Organizations",
    createOrganization: "Create organization",
    switchCurrent: ({ name, role }: { name: string | number; role: string | number }) => `Switch organization. Current: ${name}, ${role}`,
  },
  sq: {
    organizations: "Organizatat",
    createOrganization: "Krijo organizatë",
    switchCurrent: ({ name, role }: { name: string | number; role: string | number }) => `Ndërro organizatën. Aktuale: ${name}, ${role}`,
  },
})
