import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { SaveTestQuestionsInput, Test, TestSheet } from '@shigjetademy/shared/tests'
import { testsApi } from '../api/tests-api'
import { testQueryKeys } from '../utils/query-keys'

type UseSaveQuestionsParams = {
  organizationId: string
  testId: string
}

/** Saves the whole question list, and gives the cached test its new points and question count */
export function useSaveQuestions({ organizationId, testId }: UseSaveQuestionsParams) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SaveTestQuestionsInput) => testsApi.saveQuestions({ organizationId, testId, input }),
    onSuccess: (list) => {
      queryClient.setQueryData(testQueryKeys.questions({ organizationId, testId }), list)
      const totals = { max_points: list.questions.reduce((sum, question) => sum + question.points, 0), question_count: list.questions.length }
      const sheet = queryClient.setQueryData<TestSheet>(testQueryKeys.sheet({ organizationId, testId }), (current) => (current ? { ...current, ...totals } : current))
      if (!sheet) return
      queryClient.setQueryData<Test[]>(testQueryKeys.list({ organizationId, groupId: sheet.group.id }), (tests) => tests?.map((test) => (test.id === testId ? { ...test, ...totals } : test)))
    },
  })
}
