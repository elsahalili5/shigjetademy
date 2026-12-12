import type { z } from 'zod'
import type { testParamSchema } from './tests.schema.ts'

export type { CreateTestData, MarkTestAttemptInput, RecordTestResultsInput, SaveTestAnswerInput, SaveTestQuestionsInput, TestGroupQuery, UpdateTestData } from '@shigjetademy/shared/tests'

export type TestParam = z.infer<typeof testParamSchema>
