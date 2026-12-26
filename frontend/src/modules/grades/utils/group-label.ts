import type { GradeGroup } from '@shigjetademy/shared/grades'
import { localized } from '#/lib/i18n'

/** A group with its course, and whether it is archived, as a picker lists it */
const ARCHIVED = localized({ en: { suffix: ' (archived)' }, sq: { suffix: ' (arkivuar)' } })

export const getGroupLabel = (group: GradeGroup) => `${group.name} · ${group.course_name}${group.is_archived ? ARCHIVED.suffix : ''}`
