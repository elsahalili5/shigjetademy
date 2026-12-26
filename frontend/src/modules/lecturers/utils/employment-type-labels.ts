import type { EmploymentType } from '@shigjetademy/shared/lecturers'
import { localized } from '#/lib/i18n'

export const EMPLOYMENT_TYPE_LABELS = localized({
  en: {
    FULL_TIME: 'Full-time',
    PART_TIME: 'Part-time',
    CONTRACT: 'Contract',
  } satisfies Record<EmploymentType, string>,
  sq: {
    FULL_TIME: "Me kohë të plotë",
    PART_TIME: "Me kohë të pjesshme",
    CONTRACT: "Me kontratë",
  },
})
