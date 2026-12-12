// The rules of an online test's attempt, over plain data: its deadline, whether it is still open, and how an answer is marked
import type { TestAttemptStatus, TestQuestionKind } from '@shigjetademy/shared/tests'

const MINUTE_MS = 60_000

type DeadlineParams = {
  startedAt: Date
  closesAt: Date
  timeLimitMinutes: number | null
}

/** The earlier of the start plus the time limit and the test's close */
export const getAttemptDeadline = ({ startedAt, closesAt, timeLimitMinutes }: DeadlineParams) => {
  if (timeLimitMinutes === null) return closesAt
  const limitEnd = new Date(startedAt.getTime() + timeLimitMinutes * MINUTE_MS)
  return limitEnd < closesAt ? limitEnd : closesAt
}

type StatusParams = {
  submittedAt: Date | null
  deadline: Date
  now: Date
}

/** Submitted once the student submits or the deadline passes */
export const getAttemptStatus = ({ submittedAt, deadline, now }: StatusParams): TestAttemptStatus => (submittedAt || now >= deadline ? 'SUBMITTED' : 'IN_PROGRESS')

/** When the attempt ended: the student's submit, or the deadline for one left open */
export const getSubmittedAt = ({ submittedAt, deadline, now }: StatusParams) => submittedAt ?? (now >= deadline ? deadline : null)

type MarkParams = {
  kind: TestQuestionKind
  points: number
  correctOptionIds: string[]
  selectedOptionIds: string[]
  text: string | null
}

/** Choice questions are all or nothing: the exact correct options earn the points. A blank written answer earns 0; any other waits for a lecturer (null). */
export const getAutoMark = ({ kind, points, correctOptionIds, selectedOptionIds, text }: MarkParams): number | null => {
  if (kind === 'WRITTEN') return text?.trim() ? null : 0
  const selected = new Set(selectedOptionIds)
  const isExact = selected.size === correctOptionIds.length && correctOptionIds.every((id) => selected.has(id))
  return isExact ? points : 0
}

type AnswerMark = {
  awarded_points: number | null
}

/** Points so far, and how many answers still wait for a lecturer */
export const sumMarks = (answers: AnswerMark[]) => ({
  awardedPoints: answers.reduce((sum, answer) => sum + (answer.awarded_points ?? 0), 0),
  unmarkedCount: answers.filter((answer) => answer.awarded_points === null).length,
})
