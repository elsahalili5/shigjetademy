import type { GradeColumnKind } from '@shigjetademy/shared/grades'
import { localized } from '#/lib/i18n'

/** The word before a column's date: an assignment is due then, a test is held on it */
const DATE_LABELS = localized({ en: { on: 'On', due: 'Due' }, sq: { on: 'Më', due: 'Afati' } })

export const getColumnDateLabel = (kind: GradeColumnKind) => (kind === 'TEST' ? DATE_LABELS.on : DATE_LABELS.due)
