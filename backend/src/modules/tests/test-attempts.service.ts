// A student taking an online test: one attempt, started while the test is open, answered question by question and submitted by the student or by its deadline.
// Choice answers are marked as they are saved and written ones by a lecturer; the student sees marks and the correct options only once the results are released.
import type { SaveTestAnswerInput, StudentAttempt, StudentTestView } from '@shigjetademy/shared/tests'
import { HttpError, refuseField } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import { getAutoMark } from './online-test-rules.ts'
import { findReachableTest, isArchived, lockTest, requireOnline, requireViewerStudent, resultSelect, toResult, toTest } from './test-access.ts'
import type { StoredTest, TestScope } from './test-access.ts'
import { attemptSelect, getAttemptTimes, loadQuestions, questionSelect, toAnswer } from './test-attempt-view.ts'
import type { StoredAttempt, StoredQuestion } from './test-attempt-view.ts'

type ToStudentAttemptParams = {
  test: StoredTest
  attempt: StoredAttempt
  questions: StoredQuestion[]
  now: Date
}

/** Before release the student sees their own answers only: no marks, no feedback, no correct options */
const toStudentAttempt = ({ test, attempt, questions, now }: ToStudentAttemptParams): StudentAttempt => {
  const times = getAttemptTimes({ attempt, test, now })
  const isReleased = !!test.released_at
  return {
    status: times.status,
    started_at: attempt.started_at.toISOString(),
    deadline_at: times.deadline.toISOString(),
    submitted_at: times.submittedAt?.toISOString() ?? null,
    questions: questions.map((question) => ({
      id: question.id,
      kind: question.kind,
      prompt: question.prompt,
      points: question.points,
      options: question.options.map((option) => ({ id: option.id, label: option.label })),
      correct_option_ids: isReleased ? question.options.filter((option) => option.is_correct).map((option) => option.id) : null,
    })),
    answers: attempt.answers.map((answer) => (isReleased ? toAnswer(answer) : { ...toAnswer(answer), awarded_points: null, feedback: null })),
  }
}

/** The student's online test in their group, with their record */
const findStudentTest = async (scope: TestScope) => {
  const student = await requireViewerStudent(scope)
  const test = await findReachableTest(scope)
  requireOnline(test)
  return { student, test }
}

const findAttempt = ({ testId, studentId }: { testId: string; studentId: string }) =>
  prisma.testAttempt.findUnique({ where: { test_id_student_id: { test_id: testId, student_id: studentId } }, select: attemptSelect })

const loadView = async ({ scope, test, studentId }: { scope: TestScope; test: StoredTest; studentId: string }): Promise<StudentTestView> => {
  const [attempt, result] = await Promise.all([
    findAttempt({ testId: test.id, studentId }),
    test.released_at ? prisma.testResult.findUnique({ where: { test_id_student_id: { test_id: test.id, student_id: studentId } }, select: resultSelect }) : null,
  ])
  // The questions show only once the student has started
  const questions = attempt ? await loadQuestions({ db: prisma, testId: test.id }) : []
  return {
    test: toTest({ test, viewer: scope.viewer }),
    attempt: attempt ? toStudentAttempt({ test, attempt, questions, now: new Date() }) : null,
    result: result ? toResult(result) : null,
  }
}

/** The student's attempt while it is still open; 409 once it is submitted or past its deadline */
const requireOpenAttempt = async ({ test, studentId }: { test: StoredTest; studentId: string }) => {
  const attempt = await findAttempt({ testId: test.id, studentId })
  if (!attempt) throw new HttpError(409, 'Start the test first.')
  if (getAttemptTimes({ attempt, test, now: new Date() }).status === 'SUBMITTED') throw new HttpError(409, 'This test is submitted, so its answers can’t change.')
  return attempt
}

export const TestAttemptService = {
  get: async (scope: TestScope): Promise<StudentTestView> => {
    const { student, test } = await findStudentTest(scope)
    return loadView({ scope, test, studentId: student.id })
  },

  // Starting again returns the attempt already started
  start: async (scope: TestScope): Promise<StudentTestView> => {
    const { student, test } = await findStudentTest(scope)
    const now = new Date()
    const existing = await findAttempt({ testId: test.id, studentId: student.id })
    if (!existing) {
      if (isArchived(test)) throw new HttpError(403, 'This group is archived, so its tests can’t be taken.')
      if (now < test.held_at) throw new HttpError(409, 'This test hasn’t opened yet.')
      if (!test.closes_at || now >= test.closes_at) throw new HttpError(409, 'This test has closed.')
      await prisma.$transaction(async (tx) => {
        // Locked, so a question save running now finishes first and the student starts on the saved questions
        await lockTest({ tx, testId: test.id })
        if ((await tx.testQuestion.count({ where: { test_id: test.id } })) === 0) throw new HttpError(409, 'This test has no questions yet.')
        // The unique attempt per student keeps a double start to one
        await tx.testAttempt.upsert({
          where: { test_id_student_id: { test_id: test.id, student_id: student.id } },
          create: { test_id: test.id, student_id: student.id, started_at: now },
          update: {},
        })
      })
    }
    return loadView({ scope, test, studentId: student.id })
  },

  saveAnswer: async ({ data, questionId, ...scope }: TestScope & { questionId: string; data: SaveTestAnswerInput }): Promise<StudentTestView> => {
    const { student, test } = await findStudentTest(scope)
    const attempt = await requireOpenAttempt({ test, studentId: student.id })
    const question = await prisma.testQuestion.findFirst({ where: { id: questionId, test_id: test.id }, select: questionSelect })
    if (!question) throw new HttpError(404, 'Question not found')
    const optionIds = new Set(question.options.map((option) => option.id))
    const isWritten = question.kind === 'WRITTEN'
    const selected = isWritten ? [] : [...new Set(data.selected_option_ids)]
    if (selected.some((id) => !optionIds.has(id))) throw refuseField({ field: 'selected_option_ids', status: 400, message: 'Choose from the question’s options.' })
    if (question.kind === 'SINGLE_CHOICE' && selected.length > 1) throw refuseField({ field: 'selected_option_ids', status: 400, message: 'Choose one option.' })
    const text = isWritten ? data.text : null
    const awarded = getAutoMark({
      kind: question.kind,
      points: question.points,
      correctOptionIds: question.options.filter((option) => option.is_correct).map((option) => option.id),
      selectedOptionIds: selected,
      text,
    })
    const columns = { selected_option_ids: selected, text, awarded_points: awarded, feedback: null }
    await prisma.testAnswer.upsert({
      where: { attempt_id_question_id: { attempt_id: attempt.id, question_id: question.id } },
      create: { attempt_id: attempt.id, question_id: question.id, ...columns },
      update: columns,
    })
    return loadView({ scope, test, studentId: student.id })
  },

  // Submitting twice changes nothing
  submit: async (scope: TestScope): Promise<StudentTestView> => {
    const { student, test } = await findStudentTest(scope)
    const attempt = await findAttempt({ testId: test.id, studentId: student.id })
    if (!attempt) throw new HttpError(409, 'Start the test first.')
    // Past its deadline it already counts as submitted then
    if (getAttemptTimes({ attempt, test, now: new Date() }).status === 'IN_PROGRESS') await prisma.testAttempt.update({ where: { id: attempt.id }, data: { submitted_at: new Date() } })
    return loadView({ scope, test, studentId: student.id })
  },
}
