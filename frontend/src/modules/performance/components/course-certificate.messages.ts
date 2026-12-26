import { defineMessages } from '#/lib/i18n'

export const courseCertificateMessages = defineMessages({
  en: {
    attendance: "Attendance",
    finalResult: "Final result",
    certificateOfCompletion: "Certificate of completion",
    thisCertifiesThat: "This certifies that",
    hasCompletedTheCourse: "has completed the course",
    level: (level: string) => ` · Level ${level}`,
    withGroup: ({ group, from, to }: { group: string; from: string; to: string }) => `with ${group}, from ${from} to ${to}`,
    issuedOn: (day: string) => `Issued on ${day}`,
    number: (number: string) => `No. ${number}`,
    lecturer: 'Lecturer',
    director: 'Director',
    certificateFor: ({ name }: { name: string | number }) => `Certificate of completion for ${name}`,
  },
  sq: {
    attendance: "Prezenca",
    finalResult: "Rezultati përfundimtar",
    certificateOfCompletion: "Certifikatë përfundimi",
    thisCertifiesThat: "Vërtetohet se",
    hasCompletedTheCourse: "ka përfunduar kursin",
    level: (level: string) => ` · Niveli ${level}`,
    withGroup: ({ group, from, to }: { group: string; from: string; to: string }) => `me ${group}, nga ${from} deri më ${to}`,
    issuedOn: (day: string) => `Lëshuar më ${day}`,
    number: (number: string) => `Nr. ${number}`,
    lecturer: 'Ligjëruesi',
    director: 'Drejtori',
    certificateFor: ({ name }: { name: string | number }) => `Certifikatë përfundimi për ${name}`,
  },
})
