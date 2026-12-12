// Tests: paper tests a group's lecturers set and record each student's result for, and online tests students take in the app. The forms and the endpoints share these schemas and response shapes.
import { z } from 'zod'

export const TEST_TITLE_MAX_LENGTH = 150

export const TEST_DESCRIPTION_MAX_LENGTH = 5000

/** The most points a test can be out of */
export const TEST_MAX_POINTS = 1000

export const TEST_FEEDBACK_MAX_LENGTH = 2000

export const TEST_FORMATS = ['PAPER', 'ONLINE'] as const

export type TestFormat = (typeof TEST_FORMATS)[number]

/** The longest time limit an online test can have, in minutes */
export const TEST_TIME_LIMIT_MAX_MINUTES = 600

/** What every test has, and what can change after it is set. An empty description is none.
 * A paper test is held at held_at and out of max_points; an online test is open from held_at to closes_at and its max is the sum of its questions' points. */
export const testDetailsSchema = z.object({
  title: z.string().trim().min(1, 'Write a title.').max(TEST_TITLE_MAX_LENGTH, `Keep the title under ${TEST_TITLE_MAX_LENGTH} characters.`),
  description: z.string().trim().max(TEST_DESCRIPTION_MAX_LENGTH, `Keep the description under ${TEST_DESCRIPTION_MAX_LENGTH} characters.`),
  format: z.enum(TEST_FORMATS, 'Choose paper or online.').default('PAPER'),
  /** An ISO timestamp in UTC, like 2026-11-20T09:00:00.000Z */
  held_at: z.iso.datetime({ error: 'Choose the day and time of the test.' }),
  closes_at: z.iso.datetime({ error: 'Choose when the test closes.' }).nullable().default(null),
  time_limit_minutes: z
    .number('Enter whole minutes, like 45.')
    .int('Enter whole minutes, like 45.')
    .min(1, 'The time limit must be at least 1 minute.')
    .max(TEST_TIME_LIMIT_MAX_MINUTES, `The time limit can be at most ${TEST_TIME_LIMIT_MAX_MINUTES} minutes.`)
    .nullable()
    .default(null),
  max_points: z.number('Enter whole points, like 20.').int('Enter whole points, like 20.').min(1, 'Points must be at least 1.').max(TEST_MAX_POINTS, `Points can be at most ${TEST_MAX_POINTS}.`).nullable().default(null),
})

type TestDetails = z.infer<typeof testDetailsSchema>

/** A paper test needs its max points; an online test needs a close after it opens */
const refineTestDetails = (details: TestDetails, context: z.RefinementCtx) => {
  if (details.format === 'PAPER' && details.max_points === null) context.addIssue({ code: 'custom', path: ['max_points'], message: 'Enter whole points, like 20.' })
  if (details.format !== 'ONLINE') return
  if (details.closes_at === null) {
    context.addIssue({ code: 'custom', path: ['closes_at'], message: 'Choose when the test closes.' })
    return
  }
  if (Date.parse(details.closes_at) <= Date.parse(details.held_at)) context.addIssue({ code: 'custom', path: ['closes_at'], message: 'The test must close after it opens.' })
}

export const createTestSchema = testDetailsSchema.extend({ group_id: z.uuid('Choose a group.') }).superRefine(refineTestDetails)

export type CreateTestInput = z.input<typeof createTestSchema>

/** The body once parsed, with its defaults filled in */
export type CreateTestData = z.output<typeof createTestSchema>

/** A test's group and format stay */
export const updateTestSchema = testDetailsSchema.superRefine(refineTestDetails)

export type UpdateTestInput = z.input<typeof updateTestSchema>

export type UpdateTestData = z.output<typeof updateTestSchema>

export const TEST_QUESTION_KINDS = ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'WRITTEN'] as const

export type TestQuestionKind = (typeof TEST_QUESTION_KINDS)[number]

export const TEST_QUESTIONS_MAX = 100

export const TEST_OPTIONS_MAX = 10

export const TEST_QUESTION_PROMPT_MAX_LENGTH = 2000

export const TEST_OPTION_LABEL_MAX_LENGTH = 500

export const TEST_QUESTION_POINTS_MAX = 100

export const TEST_ANSWER_MAX_LENGTH = 10000

export const testOptionInputSchema = z.object({
  label: z.string().trim().min(1, 'Write the option.').max(TEST_OPTION_LABEL_MAX_LENGTH, `Keep an option under ${TEST_OPTION_LABEL_MAX_LENGTH} characters.`),
  is_correct: z.boolean(),
})

/** A choice question has 2 or more options: exactly one correct for single choice, at least one for multiple choice. A written question has none. */
export const testQuestionInputSchema = z
  .object({
    kind: z.enum(TEST_QUESTION_KINDS, 'Choose the kind of question.'),
    prompt: z.string().trim().min(1, 'Write the question.').max(TEST_QUESTION_PROMPT_MAX_LENGTH, `Keep a question under ${TEST_QUESTION_PROMPT_MAX_LENGTH} characters.`),
    points: z.number('Enter whole points, like 2.').int('Enter whole points, like 2.').min(1, 'Points must be at least 1.').max(TEST_QUESTION_POINTS_MAX, `A question is worth at most ${TEST_QUESTION_POINTS_MAX} points.`),
    options: z.array(testOptionInputSchema).max(TEST_OPTIONS_MAX, `A question has at most ${TEST_OPTIONS_MAX} options.`),
  })
  .superRefine((question, context) => {
    if (question.kind === 'WRITTEN') {
      if (question.options.length > 0) context.addIssue({ code: 'custom', path: ['options'], message: 'A written question has no options.' })
      return
    }
    if (question.options.length < 2) {
      context.addIssue({ code: 'custom', path: ['options'], message: 'Add at least 2 options.' })
      return
    }
    const correct = question.options.filter((option) => option.is_correct).length
    if (question.kind === 'SINGLE_CHOICE' && correct !== 1) context.addIssue({ code: 'custom', path: ['options'], message: 'Mark exactly one option correct.' })
    if (question.kind === 'MULTIPLE_CHOICE' && correct === 0) context.addIssue({ code: 'custom', path: ['options'], message: 'Mark at least one option correct.' })
  })

export type TestQuestionInput = z.infer<typeof testQuestionInputSchema>

/** An online test's whole question list, saved at once and in order */
export const saveTestQuestionsSchema = z.object({
  questions: z
    .array(testQuestionInputSchema)
    .min(1, 'Add at least one question.')
    .max(TEST_QUESTIONS_MAX, `A test has at most ${TEST_QUESTIONS_MAX} questions.`)
    .refine((questions) => questions.reduce((sum, question) => sum + question.points, 0) <= TEST_MAX_POINTS, `A test is worth at most ${TEST_MAX_POINTS} points in all.`),
})

export type SaveTestQuestionsInput = z.infer<typeof saveTestQuestionsSchema>

/** A student's answer to one question: the options they chose, or what they wrote */
export const saveTestAnswerSchema = z.object({
  selected_option_ids: z.array(z.uuid('Invalid option id')).max(TEST_OPTIONS_MAX),
  text: z.string().max(TEST_ANSWER_MAX_LENGTH, `Keep an answer under ${TEST_ANSWER_MAX_LENGTH} characters.`),
})

export type SaveTestAnswerInput = z.infer<typeof saveTestAnswerSchema>

/** A lecturer's marks for a student's written answers */
export const markTestAttemptSchema = z.object({
  marks: z
    .array(
      z.object({
        question_id: z.uuid('Invalid question id'),
        awarded_points: z.number('Enter whole points.').int('Enter whole points.').min(0, 'Points can’t be below 0.').max(TEST_QUESTION_POINTS_MAX, `Points can be at most ${TEST_QUESTION_POINTS_MAX}.`),
        feedback: z.string().trim().max(TEST_FEEDBACK_MAX_LENGTH, `Keep the note under ${TEST_FEEDBACK_MAX_LENGTH} characters.`),
      }),
    )
    .refine((marks) => new Set(marks.map((mark) => mark.question_id)).size === marks.length, 'Each question can be marked only once.'),
})

export type MarkTestAttemptInput = z.infer<typeof markTestAttemptSchema>

export const testGroupQuerySchema = z.object({
  group_id: z.uuid('Choose a group.'),
})

export type TestGroupQuery = z.infer<typeof testGroupQuerySchema>

/** One student's line on the results sheet: points, or absent with none, or neither to leave them without a result; a note only beside a result */
export const testResultEntrySchema = z
  .object({
    student_id: z.uuid('Choose a student.'),
    points: z.number('Enter whole points.').int('Enter whole points.').min(0, 'Points can’t be below 0.').max(TEST_MAX_POINTS, `Points can be at most ${TEST_MAX_POINTS}.`).nullable(),
    is_absent: z.boolean(),
    feedback: z.string().trim().max(TEST_FEEDBACK_MAX_LENGTH, `Keep the note under ${TEST_FEEDBACK_MAX_LENGTH} characters.`),
  })
  .superRefine((entry, context) => {
    if (entry.is_absent && entry.points !== null) context.addIssue({ code: 'custom', path: ['points'], message: 'An absent student has no points.' })
    if (!entry.is_absent && entry.points === null && entry.feedback) context.addIssue({ code: 'custom', path: ['points'], message: 'Give points or mark the student absent.' })
  })

export type TestResultEntry = z.infer<typeof testResultEntrySchema>

/** The whole results sheet, saved at once; each student at most once */
export const recordTestResultsSchema = z.object({
  results: z.array(testResultEntrySchema).refine((entries) => new Set(entries.map((entry) => entry.student_id)).size === entries.length, 'Each student can be on the sheet only once.'),
})

export type RecordTestResultsInput = z.infer<typeof recordTestResultsSchema>

/** A group the viewer reaches; can_set says whether they may set tests there now */
export type TestGroup = {
  id: string
  name: string
  course_name: string
  is_archived: boolean
  can_set: boolean
}

export type TestAuthor = {
  membership_id: string
  first_name: string
  last_name: string
}

/** One test. Dates are ISO timestamps in UTC. */
export type Test = {
  id: string
  group: Pick<TestGroup, 'id' | 'name' | 'course_name'>
  title: string
  description: string | null
  format: TestFormat
  held_at: string
  /** An online test's close; null for paper */
  closes_at: string | null
  time_limit_minutes: number | null
  max_points: number
  /** When an online test's results went out; null before, and always for paper */
  released_at: string | null
  /** An online test's questions; 0 for paper */
  question_count: number
  author: TestAuthor
  created_at: string
  updated_at: string
  /** The group's lecturers, the owner and admins with Tests change and remove it and record its results, until the group is archived */
  can_edit: boolean
  can_remove: boolean
}

/** A student's recorded result: points, or absent with none, and an optional note */
export type TestResult = {
  points: number | null
  is_absent: boolean
  feedback: string | null
  recorded_at: string
}

export type TestStudent = {
  id: string
  first_name: string
  last_name: string
  student_number: string
}

/** One actively enrolled student and their result, or null before one is recorded */
export type TestSheetRow = {
  student: TestStudent
  result: TestResult | null
  /** An online test's attempt by the student; null if they haven't started, and always for paper */
  attempt: TestAttemptSummary | null
}

/** A test as its setters see it: every actively enrolled student of the group, by name, with their result */
export type TestSheet = Test & {
  rows: TestSheetRow[]
}

/** A test as its student sees it, with only their own result and, online, their attempt */
export type StudentTest = Test & {
  result: TestResult | null
  attempt: StudentAttemptSummary | null
}

export type TestAttemptStatus = 'IN_PROGRESS' | 'SUBMITTED'

/** A student's attempt as its student sees it in the list */
export type StudentAttemptSummary = {
  status: TestAttemptStatus
  deadline_at: string
}

/** A student's attempt as the test's setters see it on the sheet */
export type TestAttemptSummary = StudentAttemptSummary & {
  started_at: string
  submitted_at: string | null
  /** Points awarded so far */
  awarded_points: number
  /** Written answers still to mark */
  unmarked_count: number
}

export type TestQuestionOption = {
  id: string
  label: string
  is_correct: boolean
}

/** A question as its setters see it, with the correct options */
export type TestQuestion = {
  id: string
  kind: TestQuestionKind
  prompt: string
  points: number
  options: TestQuestionOption[]
}

/** An online test's questions for its setters; locked once any student starts */
export type TestQuestionList = {
  questions: TestQuestion[]
  is_locked: boolean
}

/** What a student answered; points and feedback once marked */
export type TestAnswer = {
  question_id: string
  selected_option_ids: string[]
  text: string | null
  awarded_points: number | null
  feedback: string | null
}

/** A question as a student sees it: the correct options only once the results are released */
export type StudentTestQuestion = {
  id: string
  kind: TestQuestionKind
  prompt: string
  points: number
  options: { id: string; label: string }[]
  /** Null until the results are released */
  correct_option_ids: string[] | null
}

/** The student's own attempt at an online test, with its questions; marks and correct answers only once released */
export type StudentAttempt = {
  status: TestAttemptStatus
  started_at: string
  deadline_at: string
  submitted_at: string | null
  questions: StudentTestQuestion[]
  answers: TestAnswer[]
}

/** An online test as its student sees it: their attempt once started, and their result once released */
export type StudentTestView = {
  test: Test
  attempt: StudentAttempt | null
  result: TestResult | null
}

/** One student's attempt for the test's setters to mark */
export type TestAttemptReview = {
  test: Test
  student: TestStudent
  attempt: TestAttemptSummary
  questions: TestQuestion[]
  answers: TestAnswer[]
}
