import type { WeekStart } from '@shigjetademy/shared/organization-settings'
import { localized } from '#/lib/i18n'

export const WEEK_START_LABELS = localized({
  en: {
    MONDAY: 'Monday',
    SUNDAY: 'Sunday',
  } satisfies Record<WeekStart, string>,
  sq: {
    MONDAY: "E hënë",
    SUNDAY: "E diel",
  },
})
