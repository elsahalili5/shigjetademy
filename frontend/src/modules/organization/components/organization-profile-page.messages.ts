import { defineMessages } from '#/lib/i18n'

export const organizationProfilePageMessages = defineMessages({
  en: {
    organizationProfile: "Organization profile",
    back: "Back",
    organizationProfile2: "organization profile",
    status: "Status",
    onlyShigjetademyCanChange: "Only Shigjetademy can change these",
    loading: "Loading",
    ownerOnly: 'only the owner can change these details',
    joined: (day: string) => `Joined ${day}`,
  },
  sq: {
    organizationProfile: "Profili i organizatës",
    back: "Kthehu",
    organizationProfile2: "profili i organizatës",
    status: "Statusi",
    onlyShigjetademyCanChange: "Vetëm Shigjetademy mund t’i ndryshojë këto",
    loading: "Duke u ngarkuar",
    ownerOnly: 'vetëm pronari mund t’i ndryshojë këto të dhëna',
    joined: (day: string) => `U bashkua më ${day}`,
  },
})
