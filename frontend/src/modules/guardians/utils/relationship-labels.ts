import type { GuardianRelationship } from '@shigjetademy/shared/guardians'
import { localized } from '#/lib/i18n'

export const RELATIONSHIP_LABELS = localized({
  en: {
    MOTHER: 'Mother',
    FATHER: 'Father',
    LEGAL_GUARDIAN: 'Legal guardian',
    GRANDPARENT: 'Grandparent',
    OTHER: 'Other',
  } satisfies Record<GuardianRelationship, string>,
  sq: {
    MOTHER: "Nëna",
    FATHER: "Babai",
    LEGAL_GUARDIAN: "Kujdestar ligjor",
    GRANDPARENT: "Gjysh/gjyshe",
    OTHER: "Tjetër",
  },
})
