import type { HandInStatus } from '@shigjetademy/shared/assignments'
import { localized } from '#/lib/i18n'

export const HAND_IN_STATUS_LABELS = localized({
  en: {
    NOT_HANDED_IN: 'Not handed in',
    HANDED_IN: 'Handed in',
    LATE: 'Late',
    MARKED: 'Marked',
  } satisfies Record<HandInStatus, string>,
  sq: {
    NOT_HANDED_IN: "Pa dorëzuar",
    HANDED_IN: "Dorëzuar",
    LATE: "Me vonesë",
    MARKED: "Vlerësuar",
  },
})
