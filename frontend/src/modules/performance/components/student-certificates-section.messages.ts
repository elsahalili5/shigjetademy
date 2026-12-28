import { defineMessages } from '#/lib/i18n'

export const studentCertificatesSectionMessages = defineMessages({
  en: {
    certificates: 'Certificates',
    noGroups: 'Not in a group you report on, so there is no certificate to issue.',
    issuedOn: (date: string) => `Issued ${date}`,
    notIssuedYet: 'Not issued yet',
    open: 'Open',
    openFor: (course: string) => `Open the certificate for ${course}`,
  },
  sq: {
    certificates: 'Certifikatat',
    noGroups: 'Nuk është në asnjë grup për të cilin raportoni, ndaj nuk ka certifikatë për të lëshuar.',
    issuedOn: (date: string) => `Lëshuar më ${date}`,
    notIssuedYet: 'Ende e palëshuar',
    open: 'Hape',
    openFor: (course: string) => `Hape certifikatën për ${course}`,
  },
})
