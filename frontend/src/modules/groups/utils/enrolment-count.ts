import { localized } from '#/lib/i18n'
import type { Group } from '@shigjetademy/shared/groups'

/** No seat left; a group without a capacity never fills */
export const isGroupFull = (group: Pick<Group, 'capacity' | 'enrolled_count'>) => group.capacity !== null && group.enrolled_count >= group.capacity

/** "18/20", "20/20 · Full", or "3 students" for a group without a capacity */
const COUNT_COPY = localized({
  en: { students: (count: number) => (count === 1 ? '1 student' : `${count} students`), full: 'Full' },
  sq: { students: (count: number) => `${count} nxënës`, full: 'Plot' },
})

export const getEnrolmentCountLabel = (group: Pick<Group, 'capacity' | 'enrolled_count'>) => {
  if (group.capacity === null) return COUNT_COPY.students(group.enrolled_count)
  const count = `${group.enrolled_count}/${group.capacity}`
  return isGroupFull(group) ? `${count} · ${COUNT_COPY.full}` : count
}
