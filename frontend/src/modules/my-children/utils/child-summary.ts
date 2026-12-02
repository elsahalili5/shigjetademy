import type { StudentAssignment } from '@shigjetademy/shared/assignments'
import type { StudentTest } from '@shigjetademy/shared/tests'
import type { TimetableItem } from '#/modules/timetable/utils/timetable-week'

const DUE_SOON_LIMIT = 3

export type ChildSummary = {
  /** Today's lessons, assignments due and tests, earliest first */
  today: TimetableItem[]
  /** Work not handed in, soonest due first, the overdue first of all */
  dueSoon: StudentAssignment[]
  toDoCount: number
  overdueCount: number
  /** The next test not held yet */
  nextTest: StudentTest | null
}

type GetChildSummaryParams = {
  /** The items on today's day of the child's week */
  todayItems: TimetableItem[]
  assignments: StudentAssignment[]
  tests: StudentTest[]
  now: Date
}

/** What a parent needs first about one child: today, what is due and the next test */
export const getChildSummary = ({ todayItems, assignments, tests, now }: GetChildSummaryParams): ChildSummary => {
  const open = assignments.filter((assignment) => assignment.status === 'NOT_HANDED_IN').sort((a, b) => a.due_at.localeCompare(b.due_at))
  const isOverdue = (assignment: StudentAssignment) => new Date(assignment.due_at).getTime() < now.getTime()
  const nextTest = tests.filter((test) => new Date(test.held_at).getTime() >= now.getTime()).sort((a, b) => a.held_at.localeCompare(b.held_at))[0] ?? null
  return {
    today: todayItems,
    dueSoon: open.slice(0, DUE_SOON_LIMIT),
    toDoCount: open.filter((assignment) => !isOverdue(assignment)).length,
    overdueCount: open.filter(isOverdue).length,
    nextTest,
  }
}
