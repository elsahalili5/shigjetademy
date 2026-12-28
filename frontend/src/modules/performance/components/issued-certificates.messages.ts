import { defineMessages } from '#/lib/i18n'

export const issuedCertificatesMessages = defineMessages({
  en: {
    certificates: 'Certificates',
    noCertificatesYet: 'No certificates yet',
    noCertificatesHint: 'When the school issues a certificate of completion for a course, it shows here to open and download.',
    issuedOn: (date: string) => `Issued ${date}`,
    open: 'Open',
    openFor: (course: string) => `Open the certificate for ${course}`,
    downloadPdf: 'Download PDF',
    inThePrintWindow: 'In the print window, choose “Save as PDF” and landscape.',
  },
  sq: {
    certificates: 'Certifikatat',
    noCertificatesYet: 'Ende pa certifikata',
    noCertificatesHint: 'Kur shkolla lëshon një certifikatë përfundimi për një kurs, ajo shfaqet këtu për ta hapur dhe shkarkuar.',
    issuedOn: (date: string) => `Lëshuar më ${date}`,
    open: 'Hape',
    openFor: (course: string) => `Hape certifikatën për ${course}`,
    downloadPdf: 'Shkarko PDF',
    inThePrintWindow: 'Në dritaren e printimit, zgjidhni “Ruaj si PDF” dhe orientimin horizontal.',
  },
})
