import type { CourseStatus } from '@shigjetademy/shared/courses'
import { localized } from '#/lib/i18n'

export const COURSE_STATUS_LABELS = localized({
  en: {
    ACTIVE: 'Active',
    ARCHIVED: 'Archived',
  } satisfies Record<CourseStatus, string>,
  sq: {
    ACTIVE: "Aktiv",
    ARCHIVED: "Arkivuar",
  },
})
