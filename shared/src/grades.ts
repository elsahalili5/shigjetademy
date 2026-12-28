// Grades: a read-only gradebook filled in from marked assignment hand-ins and recorded test results. Nothing is stored for it; each cell and average is worked out when it is read.
import { z } from 'zod'
import type { AcademicTerm } from './academic-periods.ts'
import type { StudentAttendanceSummary } from './student-roster.ts'

export const gradeGroupQuerySchema = z.object({
  group_id: z.uuid('Choose a group.'),
})

export type GradeGroupQuery = z.infer<typeof gradeGroupQuerySchema>

/** A report covers one term; without one it covers the term that holds today */
export const gradeReportQuerySchema = z.object({
  term_id: z.uuid('Choose a term.').optional(),
})

export type GradeReportQuery = z.infer<typeof gradeReportQuerySchema>


/** A whole: averages are points over max points times this */
export const PERCENT = 100

/** Students averaging under this percent are flagged in reports */
export const PASS_MARK_PERCENT = 50

/** A group the viewer reads grades for */
export type GradeGroup = {
  id: string
  name: string
  course_name: string
  is_archived: boolean
}

/** What a gradebook column is: an assignment with points, or a test */
export type GradeColumnKind = 'ASSIGNMENT' | 'TEST'

/** A gradebook column. date is an assignment's due date or a test's day and time, an ISO timestamp in UTC. */
export type GradeColumn = {
  kind: GradeColumnKind
  id: string
  title: string
  date: string
  max_points: number
}

/**
 * Where one student stands on one column. Both: marked with points, or not due (held) yet. An assignment: handed in and waiting, or missing past the due date.
 * A test: absent, or not recorded yet once it was held.
 */
export type GradeCellStatus = 'MARKED' | 'HANDED_IN' | 'MISSING' | 'NOT_DUE' | 'ABSENT' | 'NOT_RECORDED'

/** One student's result on one column; points once marked, and feedback once marked or noted beside an absence */
export type GradeCell = {
  column_id: string
  status: GradeCellStatus
  points: number | null
  feedback: string | null
}

/** Points over max points of marked work only; missing work and absences don't count. percent is rounded to a whole number. */
export type GradeAverage = {
  points: number
  max_points: number
  percent: number
}

export type GradeStudent = {
  id: string
  first_name: string
  last_name: string
}

/** One student's row: a cell per column, in column order */
export type GradebookRow = {
  student: GradeStudent
  cells: GradeCell[]
  average: GradeAverage | null
}

/** A group's gradebook: its assignments with points and its tests by date, and its actively enrolled students by name */
export type Gradebook = {
  group: GradeGroup
  columns: GradeColumn[]
  rows: GradebookRow[]
}

/** One column and the student's own result on it */
export type StudentGrade = {
  column: GradeColumn
  cell: GradeCell
}

/** One of a student's groups, with their own results by date and their average there */
export type StudentGroupGrades = {
  group: GradeGroup
  grades: StudentGrade[]
  average: GradeAverage | null
}

/** A term a report can cover, with the name of its year, since terms of different years often share a name */
export type ReportTerm = AcademicTerm & {
  year_name: string
}

/** The terms to pick from, newest first, and the one the report covers; null when no terms are set up, so every date counts */
export type ReportTerms = {
  terms: ReportTerm[]
  term: ReportTerm | null
}

/** The average over marked work, and how much work is marked or missing; only assignments are ever missing */
export type Performance = {
  average: GradeAverage | null
  marked_count: number
  missing_count: number
}

/** How one group did in the term: its actively enrolled students and all their work together */
export type GroupPerformance = Performance & {
  group: GradeGroup
  student_count: number
}

/** Every group the viewer reaches, by name, for one term, and how many students average under the pass mark in at least one of them */
export type GradeOverview = ReportTerms & {
  groups: GroupPerformance[]
  below_pass_count: number
}

/** How one student did in a group in the term */
export type StudentPerformance = Performance & {
  student: GradeStudent
}

/** One group's actively enrolled students, by name, for one term */
export type GroupReport = ReportTerms & {
  group: GradeGroup
  students: StudentPerformance[]
}

/** One student's report for one term: their work and average in each group the viewer reaches and they are actively enrolled in, by group name */
export type StudentReport = ReportTerms & {
  student: GradeStudent
  groups: StudentGroupGrades[]
}

/** One group on a report card: its lecturer, the student's average over marked work, how much work was marked or missing, and attendance in the term */
export type ReportCardGroup = {
  group: GradeGroup
  /** The group's lecturer today; null without one */
  lecturer_name: string | null
  average: GradeAverage | null
  marked_count: number
  missing_count: number
  attendance: StudentAttendanceSummary
}

/** A student's report card for one term, from the grades and attendance already in the app, ready to print */
export type ReportCard = ReportTerms & {
  organization: { name: string; address: string | null; phone: string | null; email: string | null }
  student: GradeStudent & { student_number: string; date_of_birth: string | null }
  groups: ReportCardGroup[]
  /** Over every group's marked work together */
  average: GradeAverage | null
  attendance: StudentAttendanceSummary
  /** The organization's calendar day it was produced */
  issued_on: string
}

/** A certificate that a student completed a course with one of its groups, built from what the app already holds; nothing is stored for it */
export type CourseCertificate = {
  organization: { name: string; address: string | null }
  student: { id: string; first_name: string; last_name: string; student_number: string }
  course: { name: string; level: string }
  group: { id: string; name: string }
  /** The day the student joined the group */
  started_on: string
  /** The day the group's term or school year ends, or today if that is still ahead */
  finished_on: string
  lecturer_name: string | null
  /** The owner, who signs as director */
  director_name: string | null
  /** Present and late lessons over every marked lesson; null with nothing marked */
  attendance_percent: number | null
  /** The average over the group's marked work; null with nothing marked */
  average_percent: number | null
  /** The organization's calendar day it was produced */
  issued_on: string
  /** The same for the same student and group every time, so a reprint matches */
  certificate_number: string
}

/** Reads an issued certificate back from where it was stored, so a damaged row fails loudly instead of showing wrong text */
export const courseCertificateSchema = z.object({
  organization: z.object({ name: z.string(), address: z.string().nullable() }),
  student: z.object({ id: z.string(), first_name: z.string(), last_name: z.string(), student_number: z.string() }),
  course: z.object({ name: z.string(), level: z.string() }),
  group: z.object({ id: z.string(), name: z.string() }),
  started_on: z.string(),
  finished_on: z.string(),
  lecturer_name: z.string().nullable(),
  director_name: z.string().nullable(),
  attendance_percent: z.number().nullable(),
  average_percent: z.number().nullable(),
  issued_on: z.string(),
  certificate_number: z.string(),
}) satisfies z.ZodType<CourseCertificate>

/** The certificate as staff see it before or after issuing: when it was issued to the student, or null while it hasn't been */
export type StaffCertificate = CourseCertificate & {
  issued_at: string | null
}

/** A certificate the school issued, as the student and their parents read it: kept as it read when issued */
export type IssuedCertificate = {
  id: string
  issued_at: string
  certificate: CourseCertificate
}

/** What issuing did: the first issue tells the student and parents; issuing again only updates what it says */
export type IssueCertificateResult = {
  issued_at: string
  is_first_issue: boolean
}

/** One of the student's groups on their page, and whether its certificate was issued */
export type StudentCertificateStatus = {
  group: GradeGroup
  issued_at: string | null
}
