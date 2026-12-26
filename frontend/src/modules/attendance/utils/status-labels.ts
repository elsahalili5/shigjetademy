import type { AttendanceStatus } from '@shigjetademy/shared/attendance'
import { localized } from '#/lib/i18n'

export const ATTENDANCE_STATUS_LABELS = localized({
  en: {
    PRESENT: 'Present',
    TARDY: 'Tardy',
    ABSENT: 'Absent',
  } satisfies Record<AttendanceStatus, string>,
  sq: {
    PRESENT: "I pranishëm",
    TARDY: "Me vonesë",
    ABSENT: "Mungon",
  },
})

export const NOT_MARKED = localized({ en: { label: 'Not marked' }, sq: { label: 'Pa shënuar' } })

/** The `chip--*` class for each status, so it reads the same wherever a mark is shown outside the marking buttons */
export const ATTENDANCE_STATUS_CHIPS = {
  PRESENT: 'chip--green',
  TARDY: 'chip--kraft',
  ABSENT: 'chip--coral',
} as const satisfies Record<AttendanceStatus, string>
