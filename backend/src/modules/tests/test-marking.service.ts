// Marking an online test and releasing its results, for its setters. Choice answers are marked as they are saved; a lecturer marks written ones once the
// attempt is submitted. Releasing, once the test has closed and every written answer is marked, writes each student's result like a paper test's sheet:
// the sum of their points, or absent for a student who never started. The gradebook, performance and notifications read those results.
import type { MarkTestAttemptInput, TestAttemptReview, TestSheet } from '@shigjetademy/shared/tests'
import type { Prisma } from '@generated/prisma/client.ts'
import { HttpError, refuseField } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import { activeEnrolments } from '@modules/groups/group-selects.ts'
import { NotificationEvents } from '@modules/notifications/notification-events.ts'
import { sumMarks } from './online-test-rules.ts'
import { findManagedTest, findReachableTest, lockTest, requireOnline, requireSetter, testStudentSelect, toTest } from './test-access.ts'
import type { StoredTest, TestScope } from './test-access.ts'
import { attemptSelect, getAttemptTimes, loadQuestions, toAnswer, toAttemptSummary, toQuestion } from './test-attempt-view.ts'
import type { StoredAttempt } from './test-attempt-view.ts'
import { TestService } from './tests.service.ts'

type StudentScope = TestScope & {
  studentId: string
}

const ATTEMPT_NOT_FOUND = 'This student hasn’t started the test.'

const findStudentAttempt = async ({ test, studentId }: { test: StoredTest; studentId: string }) => {
  const attempt = await prisma.testAttempt.findUnique({
    where: { test_id_student_id: { test_id: test.id, student_id: studentId } },
    select: { ...attemptSelect, student: { select: testStudentSelect } },
  })
  if (!attempt) throw new HttpError(404, ATTEMPT_NOT_FOUND)
  return attempt
}

type WriteResultParams = {
  tx: Prisma.TransactionClient
  organizationId: string
  test: StoredTest
  studentId: string
  attempt: StoredAttempt | null
  recordedBy: string
  recordedAt: Date
}

/** The student's result from their attempt: its points, or absent with none if they never started */
const writeResult = async ({ tx, organizationId, test, studentId, attempt, recordedBy, recordedAt }: WriteResultParams) => {
  const columns = { points: attempt ? sumMarks(attempt.answers).awardedPoints : null, is_absent: !attempt, feedback: null, recorded_at: recordedAt, recorded_by_membership_id: recordedBy }
  const result = await tx.testResult.upsert({
    where: { test_id_student_id: { test_id: test.id, student_id: studentId } },
    create: { organization_id: organizationId, test_id: test.id, student_id: studentId, ...columns },
    update: columns,
    select: { id: true },
  })
  return { id: result.id, studentId }
}

export const TestMarkingService = {
  // One student's attempt with every question, the correct options and their answers
  review: async ({ studentId, ...scope }: StudentScope): Promise<TestAttemptReview> => {
    requireSetter(scope.viewer)
    const test = await findReachableTest(scope)
    requireOnline(test)
    const [attempt, questions] = await Promise.all([
      findStudentAttempt({ test, studentId }),
      loadQuestions({ db: prisma, testId: test.id }),
    ])
    const { student, ...stored } = attempt
    return {
      test: toTest({ test, viewer: scope.viewer }),
      student,
      attempt: toAttemptSummary({ attempt: stored, test, now: new Date() }),
      questions: questions.map(toQuestion),
      answers: stored.answers.map(toAnswer),
    }
  },

  // Marks written answers of a submitted attempt; once released, the student's result follows
  mark: async ({ studentId, data, ...scope }: StudentScope & { data: MarkTestAttemptInput }): Promise<TestAttemptReview> => {
    const test = await findManagedTest(scope)
    requireOnline(test)
    const attempt = await findStudentAttempt({ test, studentId })
    if (getAttemptTimes({ attempt, test, now: new Date() }).status !== 'SUBMITTED') throw new HttpError(409, 'The student is still taking this test.')
    const written = await prisma.testQuestion.findMany({ where: { test_id: test.id, kind: 'WRITTEN' }, select: { id: true, points: true } })
    const pointsOf = new Map(written.map((question) => [question.id, question.points]))
    for (const mark of data.marks) {
      const max = pointsOf.get(mark.question_id)
      if (max === undefined) throw refuseField({ field: 'marks', status: 400, message: 'Only written questions are marked by hand.' })
      if (mark.awarded_points > max) throw refuseField({ field: 'marks', status: 400, message: `That question is worth at most ${max} points.` })
    }
    await prisma.$transaction(async (tx) => {
      for (const mark of data.marks) {
        const columns = { awarded_points: mark.awarded_points, feedback: mark.feedback || null }
        await tx.testAnswer.upsert({
          where: { attempt_id_question_id: { attempt_id: attempt.id, question_id: mark.question_id } },
          create: { attempt_id: attempt.id, question_id: mark.question_id, selected_option_ids: [], text: null, ...columns },
          update: columns,
        })
      }
      // Read under the lock, so a release running alongside is seen
      await lockTest({ tx, testId: test.id })
      const { released_at: releasedAt } = await tx.test.findUniqueOrThrow({ where: { id: test.id }, select: { released_at: true } })
      if (!releasedAt) return
      const marked = await tx.testAttempt.findUniqueOrThrow({ where: { id: attempt.id }, select: attemptSelect })
      const saved = await writeResult({ tx, organizationId: scope.organizationId, test, studentId, attempt: marked, recordedBy: scope.viewer.membershipId, recordedAt: new Date() })
      await NotificationEvents.testResultsRecorded({ tx, organizationId: scope.organizationId, actorMembershipId: scope.viewer.membershipId, testTitle: test.title, results: [saved] })
    })
    return TestMarkingService.review({ ...scope, studentId })
  },

  // Once the test has closed and every written answer is marked; releasing again is refused
  release: async (scope: TestScope): Promise<TestSheet> => {
    const test = await findManagedTest(scope)
    requireOnline(test)
    if (test.released_at) throw new HttpError(409, 'These results are already released.')
    const now = new Date()
    if (!test.closes_at || now < test.closes_at) throw new HttpError(409, 'Release the results once the test has closed.')
    await prisma.$transaction(async (tx) => {
      // Only the first of two releases at once gets past this
      const { count } = await tx.test.updateMany({ where: { id: test.id, released_at: null }, data: { released_at: now } })
      if (count === 0) throw new HttpError(409, 'These results are already released.')
      const students = await tx.student.findMany({
        where: { organization_id: scope.organizationId, status: 'ACTIVE', group_enrolments: { some: { group_id: test.group_id, ...activeEnrolments } } },
        select: { id: true, test_attempts: { where: { test_id: test.id }, select: attemptSelect } },
      })
      const unmarked = students.reduce((sum, student) => sum + (student.test_attempts[0] ? sumMarks(student.test_attempts[0].answers).unmarkedCount : 0), 0)
      if (unmarked > 0) throw new HttpError(409, `Mark the ${unmarked} written ${unmarked === 1 ? 'answer' : 'answers'} still waiting before releasing.`)
      const saved: { id: string; studentId: string }[] = []
      for (const student of students) {
        saved.push(await writeResult({ tx, organizationId: scope.organizationId, test, studentId: student.id, attempt: student.test_attempts[0] ?? null, recordedBy: scope.viewer.membershipId, recordedAt: now }))
      }
      // An attempt left open ended at its deadline; stamping it keeps it ended whatever happens to the window
      for (const student of students) {
        const attempt = student.test_attempts[0]
        if (attempt && !attempt.submitted_at) {
          await tx.testAttempt.update({ where: { id: attempt.id }, data: { submitted_at: getAttemptTimes({ attempt, test, now }).submittedAt ?? now } })
        }
      }
      await NotificationEvents.testResultsRecorded({ tx, organizationId: scope.organizationId, actorMembershipId: scope.viewer.membershipId, testTitle: test.title, results: saved })
    })
    return TestService.getSheet(scope)
  },
}
