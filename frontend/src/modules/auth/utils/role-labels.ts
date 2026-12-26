import type { MemberRole } from '@shigjetademy/shared/auth'
import { localized } from '#/lib/i18n'

export const ROLE_LABELS = localized({
  en: {
    OWNER: 'Owner',
    ADMIN: 'School admin',
    LECTURER: 'Lecturer',
    STUDENT: 'Student',
    GUARDIAN: 'Parent or guardian',
  } satisfies Record<MemberRole, string>,
  sq: {
    OWNER: "Pronar",
    ADMIN: "Administrator shkolle",
    LECTURER: "Ligjërues",
    STUDENT: "Nxënës",
    GUARDIAN: "Prind ose kujdestar",
  },
})
