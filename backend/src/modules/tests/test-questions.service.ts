// An online test's questions, for its setters. The list is saved whole and in order, and the test's max becomes the sum of its points.
// Locked once any student starts, so every attempt answers the same questions.
import type { SaveTestQuestionsInput, TestQuestionList } from '@shigjetademy/shared/tests'
import { HttpError } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import { findManagedTest, findReachableTest, requireOnline, requireSetter } from './test-access.ts'
import type { TestScope } from './test-access.ts'
import { questionOrder, questionSelect, toQuestion } from './test-attempt-view.ts'

const loadQuestionList = async (testId: string): Promise<TestQuestionList> => {
  const [questions, attempts] = await Promise.all([
    prisma.testQuestion.findMany({ where: { test_id: testId }, orderBy: questionOrder, select: questionSelect }),
    prisma.testAttempt.count({ where: { test_id: testId } }),
  ])
  return { questions: questions.map(toQuestion), is_locked: attempts > 0 }
}

export const TestQuestionService = {
  list: async (scope: TestScope): Promise<TestQuestionList> => {
    requireSetter(scope.viewer)
    const test = await findReachableTest(scope)
    requireOnline(test)
    return loadQuestionList(test.id)
  },

  // Replaces every question; refused once a student has started
  save: async ({ data, ...scope }: TestScope & { data: SaveTestQuestionsInput }): Promise<TestQuestionList> => {
    const test = await findManagedTest(scope)
    requireOnline(test)
    await prisma.$transaction(async (tx) => {
      // Checked in the transaction, so a student starting meanwhile keeps the questions they saw
      if ((await tx.testAttempt.count({ where: { test_id: test.id } })) > 0) throw new HttpError(409, 'A student has started this test, so its questions can’t change.')
      await tx.testQuestion.deleteMany({ where: { test_id: test.id } })
      for (const [position, question] of data.questions.entries()) {
        await tx.testQuestion.create({
          data: {
            test_id: test.id,
            position,
            kind: question.kind,
            prompt: question.prompt,
            points: question.points,
            options: { create: question.options.map((option, optionPosition) => ({ position: optionPosition, label: option.label, is_correct: option.is_correct })) },
          },
        })
      }
      await tx.test.update({ where: { id: test.id }, data: { max_points: data.questions.reduce((sum, question) => sum + question.points, 0) } })
    })
    return loadQuestionList(test.id)
  },
}
