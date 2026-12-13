// The lecturer forms and the endpoints that store lecturer records share these schemas.
// A lecturer is a record the school keeps, like a student: the login is optional and an invitation links it later.
import { z } from 'zod'
import type { CurrentPeriod } from './academic-periods.ts'
import { emailSchema, nameSchema } from './auth.ts'
import type { GradeAverage, GradeGroup, ReportTerms } from './grades.ts'
import type { GroupScheduleEntry, RescheduledLesson } from './groups.ts'
import { optionalText } from './organization.ts'
import type { StudentAttendanceSummary } from './student-roster.ts'

export const LECTURER_STATUSES = ['ACTIVE', 'ARCHIVED'] as const

export type LecturerStatus = (typeof LECTURER_STATUSES)[number]

export const EMPLOYMENT_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT'] as const

export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number]

const SUBJECT_MAX = 60

const SUBJECTS_MAX = 20

const LOCATIONS_MAX = 50

const NOTES_MAX = 500

const SEARCH_MAX = 80

export const LECTURER_PAGE_SIZE = 25

const LECTURER_PAGE_SIZE_MAX = 100

/** "  advanced   maths " as "advanced maths" */
export const tidySubject = (subject: string) => subject.trim().replace(/\s+/g, ' ')

/** Tidied, without empty ones, and once each whatever the case, keeping the first casing typed */
export const normalizeSubjects = (subjects: string[]) => {
  const seen = new Set<string>()
  return subjects.map(tidySubject).filter((subject) => {
    const key = subject.toLowerCase()
    if (!subject || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

const subjectsSchema = z
  .array(z.string())
  .transform(normalizeSubjects)
  .pipe(
    z
      .array(z.string().max(SUBJECT_MAX, `Keep each subject under ${SUBJECT_MAX} characters.`))
      .max(SUBJECTS_MAX, `Add at most ${SUBJECTS_MAX} subjects.`),
  )

/** A new lecturer or an edit; optional text comes in as '' when left empty */
export const lecturerSchema = z.object({
  first_name: nameSchema('Enter the first name.'),
  last_name: nameSchema('Enter the last name.'),
  email: z.union([z.literal(''), emailSchema]),
  phone: optionalText(40),
  subjects: subjectsSchema,
  employment_type: z.enum(EMPLOYMENT_TYPES, 'Choose the employment type.'),
  /** '' when the school doesn't record it */
  started_on: z.union([z.literal(''), z.iso.date('Enter the start date.')]),
  notes: optionalText(NOTES_MAX),
  department_id: z.uuid('Choose a department.').nullable(),
  location_ids: z
    .array(z.uuid('Choose one of your locations.'))
    .max(LOCATIONS_MAX)
    .transform((ids) => [...new Set(ids)]),
})

export type LecturerInput = z.infer<typeof lecturerSchema>

export const listLecturersQuerySchema = z.object({
  /** Part of a name, a subject or an email, in any case */
  search: z.string().trim().max(SEARCH_MAX).default(''),
  status: z.enum(LECTURER_STATUSES, 'Unknown status').default('ACTIVE'),
  location_id: z.uuid('Unknown location').optional(),
  department_id: z.uuid('Unknown department').optional(),
  /** One subject, in any case */
  subject: z.string().trim().max(SUBJECT_MAX).optional(),
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(LECTURER_PAGE_SIZE_MAX).default(LECTURER_PAGE_SIZE),
})

export type ListLecturersQuery = z.infer<typeof listLecturersQuerySchema>

/** Whether a login is linked to the record: none, invited by email and waiting, or linked */
export type LecturerLoginStatus = 'NONE' | 'INVITED' | 'LINKED'

export type LecturerPlace = {
  id: string
  name: string
}

export type Lecturer = {
  id: string
  first_name: string
  last_name: string
  email: string | null
  phone: string | null
  subjects: string[]
  employment_type: EmploymentType
  /** A calendar day, or null when not recorded */
  started_on: string | null
  notes: string | null
  status: LecturerStatus
  created_at: string
  department: LecturerPlace | null
  /** By name */
  locations: LecturerPlace[]
  login_status: LecturerLoginStatus
  /** The pending invitation while login_status is INVITED, else null */
  invitation: { email: string; expires_at: string } | null
}

/** "Arben Hoxha" */
export const getLecturerName = ({ first_name, last_name }: Pick<Lecturer, 'first_name' | 'last_name'>) => `${first_name} ${last_name}`

/** One page of lecturers in one status, with how many match the search and filters in each status */
export type LecturerPage = {
  lecturers: Lecturer[]
  total: number
  counts: Record<LecturerStatus, number>
}

/** A group a lecturer covers: when it meets, without its students */
export type MyTeachingCoverGroup = {
  id: string
  name: string
  course: string
  academic_year: string
  location: string | null
  /** In the organization's week */
  schedule: GroupScheduleEntry[]
}

/** A group as its permanent lecturer reads it */
export type MyTeachingGroup = MyTeachingCoverGroup & {
  /** The students in it now, by name, with nothing else about them */
  students: { id: string; first_name: string; last_name: string }[]
}

/** A substitution a lecturer covers, running now or still to come; the staff note stays out */
export type MyTeachingCover = {
  id: string
  status: 'CURRENT' | 'UPCOMING'
  start_date: string
  end_date: string
  group: MyTeachingCoverGroup
}

/** A moved lesson on My teaching: the lecturer either teaches it on its new date, or permanently taught its original slot and someone else takes it now */
export type MyTeachingRescheduledLesson = RescheduledLesson & {
  /** Whether they take it on its new date; false when it only moved away from their own slot */
  is_teaching: boolean
}

/** What a lecturer sees of their organization: their own record only, the current school year and term, and what they teach */
export type MyTeaching = {
  organization: { id: string; name: string }
  /** Null while no record is linked to their login */
  lecturer: {
    first_name: string
    last_name: string
    subjects: string[]
    employment_type: EmploymentType
    department: string | null
    locations: string[]
  } | null
  academic_year: CurrentPeriod | null
  /** The term today falls in; null between terms */
  term: CurrentPeriod | null
  /** The holiday or break covering today, if any */
  holiday: { name: string } | null
  /** The current year's next term that hasn't started yet */
  next_term: CurrentPeriod | null
  /** The active groups they permanently teach today, in a school year that includes today, by name */
  groups: MyTeachingGroup[]
  /** Soonest first */
  cover: MyTeachingCover[]
  /** Lessons moved to today or later that they teach on the new date or permanently taught at the original slot, by the day and time they moved to */
  rescheduled_lessons: MyTeachingRescheduledLesson[]
}

/** A lecturer's report covers one term, like the grades reports; without one it covers the term that holds today */
export const lecturerPerformanceQuerySchema = z.object({
  term_id: z.uuid('Choose a term.').optional(),
})

export type LecturerPerformanceQuery = z.infer<typeof lecturerPerformanceQuerySchema>

/** One lesson session of a group: its calendar day and wall-clock start */
export type LecturerSessionRef = {
  group: GradeGroup
  date: string
  start_time: string
}

/** How one of the lecturer's groups did in the term: the gradebook's average and pass mark, and attendance at the sessions the lecturer taught */
export type LecturerGroupOutcome = {
  group: GradeGroup
  student_count: number
  average: GradeAverage | null
  below_pass_count: number
  sessions_taught: number
  attendance: StudentAttendanceSummary
}

/**
 * A lecturer's teaching in a term, counted up to now. Sessions come from the lesson calendar: holidays, days off the term, lessons moved away and
 * cancelled reschedules or substitutions never count, and a covered session counts for the substitute who taught it, not the group's lecturer.
 * Outcomes and marking cover the groups the lecturer is the permanent lecturer of during the term.
 */
export type LecturerPerformance = ReportTerms & {
  lecturer: { id: string; first_name: string; last_name: string }
  load: {
    group_count: number
    student_count: number
    sessions_taught: number
    /** Of sessions_taught, those covering another lecturer's group */
    substitute_sessions: number
  }
  registers: {
    /** Sessions taught so far with a register taken */
    taken: number
    /** Sessions taught so far */
    due: number
    /** taken over due, as a whole percent; null with nothing due */
    rate: number | null
    missing_count: number
    /** The latest sessions still without a register, newest first */
    missing: LecturerSessionRef[]
  }
  marking: {
    marked: number
    waiting: number
    /** From hand-in to mark, in days with one decimal; null with nothing marked */
    average_days_to_mark: number | null
    /** Tests held (online ones closed) so far */
    tests_due: number
    /** Of those, tests with results recorded (online ones released) */
    tests_recorded: number
  }
  groups: LecturerGroupOutcome[]
}
