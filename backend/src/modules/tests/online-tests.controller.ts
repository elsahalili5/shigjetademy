import type { Response } from 'express'
import { sendError } from '@lib/httpError.ts'
import type { AuthRequest, TypedRequest } from '@lib/types.ts'
import { findSpaceViewer } from '@modules/groups/space-access.ts'
import { TestAttemptService } from './test-attempts.service.ts'
import { TestMarkingService } from './test-marking.service.ts'
import { TestQuestionService } from './test-questions.service.ts'
import type { MarkTestAttemptInput, SaveTestAnswerInput, SaveTestQuestionsInput, TestParam } from './tests.types.ts'

type TestRequest = AuthRequest & TypedRequest<unknown, TestParam>

type QuestionsRequest = AuthRequest & TypedRequest<SaveTestQuestionsInput, TestParam>

type AnswerRequest = AuthRequest & TypedRequest<SaveTestAnswerInput, TestParam & { questionId: string }>

type StudentRequest = AuthRequest & TypedRequest<unknown, TestParam & { studentId: string }>

type MarkRequest = AuthRequest & TypedRequest<MarkTestAttemptInput, TestParam & { studentId: string }>

type Handle<Request extends AuthRequest> = {
  run: (params: { req: Request; viewer: NonNullable<ReturnType<typeof findSpaceViewer>> }) => Promise<unknown>
  fallback: string
}

/** Answers 401 without a viewer, the result as data, or the service's error */
const handle =
  <Request extends AuthRequest>({ run, fallback }: Handle<Request>) =>
  async (req: Request, res: Response) => {
    try {
      const viewer = findSpaceViewer(req)
      if (!viewer) return res.status(401).json({ error: 'Unauthorized' })
      return res.status(200).json({ data: await run({ req, viewer }) })
    } catch (error) {
      return sendError({ res, error, fallback })
    }
  }

export const OnlineTestController = {
  listQuestions: handle<TestRequest>({ run: ({ req, viewer }) => TestQuestionService.list({ ...req.params, viewer }), fallback: 'Failed to fetch the questions' }),
  saveQuestions: handle<QuestionsRequest>({ run: ({ req, viewer }) => TestQuestionService.save({ ...req.params, viewer, data: req.body }), fallback: 'Failed to save the questions' }),

  getAttempt: handle<TestRequest>({ run: ({ req, viewer }) => TestAttemptService.get({ ...req.params, viewer }), fallback: 'Failed to fetch the test' }),
  startAttempt: handle<TestRequest>({ run: ({ req, viewer }) => TestAttemptService.start({ ...req.params, viewer }), fallback: 'Failed to start the test' }),
  saveAnswer: handle<AnswerRequest>({ run: ({ req, viewer }) => TestAttemptService.saveAnswer({ ...req.params, viewer, data: req.body }), fallback: 'Failed to save the answer' }),
  submitAttempt: handle<TestRequest>({ run: ({ req, viewer }) => TestAttemptService.submit({ ...req.params, viewer }), fallback: 'Failed to submit the test' }),

  reviewAttempt: handle<StudentRequest>({ run: ({ req, viewer }) => TestMarkingService.review({ ...req.params, viewer }), fallback: 'Failed to fetch the attempt' }),
  markAttempt: handle<MarkRequest>({ run: ({ req, viewer }) => TestMarkingService.mark({ ...req.params, viewer, data: req.body }), fallback: 'Failed to save the marks' }),
  release: handle<TestRequest>({ run: ({ req, viewer }) => TestMarkingService.release({ ...req.params, viewer }), fallback: 'Failed to release the results' }),
}
