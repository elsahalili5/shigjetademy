import { toDay } from '@lib/calendar-day.ts'

type AssignmentDays = {
  lecturer_id: string
  start_date: Date
  /** Null while open */
  end_date: Date | null
}

type SubstitutionDays = {
  lecturer_id: string
  end_date: Date
  cancelled_at: Date | null
}

type GetNotifiedLecturerIdsParams = {
  assignments: AssignmentDays[]
  substitutions: SubstitutionDays[]
  /** The organization's calendar day, 'YYYY-MM-DD' */
  today: string
}

/** Counts an assignment that starts later, and a substitution that has not ended or been cancelled */
export const getNotifiedLecturerIds = ({ assignments, substitutions, today }: GetNotifiedLecturerIdsParams): string[] => {
  const permanent = assignments.filter((assignment) => assignment.end_date === null || toDay(assignment.end_date) >= today)
  const covering = substitutions.filter((substitution) => !substitution.cancelled_at && toDay(substitution.end_date) >= today)
  return [...new Set([...permanent, ...covering].map((row) => row.lecturer_id))]
}
