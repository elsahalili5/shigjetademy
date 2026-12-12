import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { SaveTestAnswerInput, StudentTestView } from '@shigjetademy/shared/tests'
import { testsApi } from '../api/tests-api'
import { recordStudentView } from '../utils/cache'

type UseAttemptActionsParams = {
  organizationId: string
  testId: string
}

type SaveAnswerParams = {
  questionId: string
  input: SaveTestAnswerInput
}

/** The student's start, answer saves and submit; each puts the returned view into the cache */
export function useAttemptActions({ organizationId, testId }: UseAttemptActionsParams) {
  const queryClient = useQueryClient()
  const onSuccess = (view: StudentTestView) => recordStudentView({ queryClient, organizationId, view })
  const start = useMutation({ mutationFn: () => testsApi.startAttempt({ organizationId, testId }), onSuccess })
  const saveAnswer = useMutation({ mutationFn: ({ questionId, input }: SaveAnswerParams) => testsApi.saveAnswer({ organizationId, testId, questionId, input }), onSuccess })
  const submit = useMutation({ mutationFn: () => testsApi.submitAttempt({ organizationId, testId }), onSuccess })
  return { start, saveAnswer, submit }
}
