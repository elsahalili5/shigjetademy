import { z } from 'zod'

export { createTestSchema, markTestAttemptSchema, recordTestResultsSchema, saveTestAnswerSchema, saveTestQuestionsSchema, testGroupQuerySchema, updateTestSchema } from '@shigjetademy/shared/tests'

export const testParamSchema = z.object({
  organizationId: z.uuid('Invalid organization id'),
  testId: z.uuid('Invalid test id'),
})

export const testQuestionParamSchema = testParamSchema.extend({
  questionId: z.uuid('Invalid question id'),
})

export const testStudentParamSchema = testParamSchema.extend({
  studentId: z.uuid('Invalid student id'),
})
