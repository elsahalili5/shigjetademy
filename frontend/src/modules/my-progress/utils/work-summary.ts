import type { StudentAssignment } from '@shigjetademy/shared/assignments'

export type WorkSummary = {
  /** Not handed in and not past due yet */
  toDo: number
  /** Not handed in and past due */
  overdue: number
  /** Handed in or handed in late, waiting for a mark */
  handedIn: number
  marked: number
}

type GetWorkSummaryParams = {
  assignments: StudentAssignment[]
  now: Date
}

/** Where the student's assignments stand: what is still to do, what is overdue, what is waiting for a mark and what is marked */
export const getWorkSummary = ({ assignments, now }: GetWorkSummaryParams): WorkSummary => {
  const isOverdue = (assignment: StudentAssignment) => new Date(assignment.due_at).getTime() < now.getTime()
  return {
    toDo: assignments.filter((assignment) => assignment.status === 'NOT_HANDED_IN' && !isOverdue(assignment)).length,
    overdue: assignments.filter((assignment) => assignment.status === 'NOT_HANDED_IN' && isOverdue(assignment)).length,
    handedIn: assignments.filter((assignment) => assignment.status === 'HANDED_IN' || assignment.status === 'LATE').length,
    marked: assignments.filter((assignment) => assignment.status === 'MARKED').length,
  }
}
