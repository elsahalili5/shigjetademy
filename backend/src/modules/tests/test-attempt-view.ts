// How an online test's attempts and questions are read and shown, for its students and its setters
import type { StudentAttemptSummary, TestAnswer, TestAttemptSummary, TestQuestion } from '@shigjetademy/shared/tests'
import type { Prisma } from '@generated/prisma/client.ts'
import { getAttemptDeadline, getAttemptStatus, getSubmittedAt, sumMarks } from './online-test-rules.ts'

export const attemptSelect = {
  id: true,
  student_id: true,
  started_at: true,
  submitted_at: true,
  answers: { select: { question_id: true, selected_option_ids: true, text: true, awarded_points: true, feedback: true } },
} as const satisfies Prisma.TestAttemptSelect

export type StoredAttempt = Prisma.TestAttemptGetPayload<{ select: typeof attemptSelect }>

export const questionSelect = {
  id: true,
  kind: true,
  prompt: true,
  points: true,
  options: { orderBy: { position: 'asc' }, select: { id: true, label: true, is_correct: true } },
} as const satisfies Prisma.TestQuestionSelect

export type StoredQuestion = Prisma.TestQuestionGetPayload<{ select: typeof questionSelect }>

const questionOrder = { position: 'asc' } as const satisfies Prisma.TestQuestionOrderByWithRelationInput

/** The test's questions in order, with their options */
export const loadQuestions = ({ db, testId }: { db: Prisma.TransactionClient; testId: string }) => db.testQuestion.findMany({ where: { test_id: testId }, orderBy: questionOrder, select: questionSelect })

/** What the attempt's deadline depends on */
export type AttemptWindow = {
  closes_at: Date | null
  time_limit_minutes: number | null
}

type AttemptTimesParams = {
  attempt: Pick<StoredAttempt, 'started_at' | 'submitted_at'>
  test: AttemptWindow
  now: Date
}

/** The attempt's deadline, status and when it ended; an online test always has a close */
export const getAttemptTimes = ({ attempt, test, now }: AttemptTimesParams) => {
  const deadline = getAttemptDeadline({ startedAt: attempt.started_at, closesAt: test.closes_at ?? attempt.started_at, timeLimitMinutes: test.time_limit_minutes })
  const statusParams = { submittedAt: attempt.submitted_at, deadline, now }
  return { deadline, status: getAttemptStatus(statusParams), submittedAt: getSubmittedAt(statusParams) }
}

export const toStudentAttemptSummary = (params: AttemptTimesParams): StudentAttemptSummary => {
  const times = getAttemptTimes(params)
  return { status: times.status, deadline_at: times.deadline.toISOString() }
}

type AttemptSummaryParams = AttemptTimesParams & {
  attempt: StoredAttempt
}

export const toAttemptSummary = (params: AttemptSummaryParams): TestAttemptSummary => {
  const times = getAttemptTimes(params)
  const marks = sumMarks(params.attempt.answers)
  return {
    status: times.status,
    deadline_at: times.deadline.toISOString(),
    started_at: params.attempt.started_at.toISOString(),
    submitted_at: times.submittedAt?.toISOString() ?? null,
    awarded_points: marks.awardedPoints,
    unmarked_count: marks.unmarkedCount,
  }
}

export const toAnswer = (answer: StoredAttempt['answers'][number]): TestAnswer => ({
  question_id: answer.question_id,
  selected_option_ids: answer.selected_option_ids,
  text: answer.text,
  awarded_points: answer.awarded_points,
  feedback: answer.feedback,
})

export const toQuestion = (question: StoredQuestion): TestQuestion => ({ id: question.id, kind: question.kind, prompt: question.prompt, points: question.points, options: question.options })
