import { useQuery } from '@tanstack/react-query'
import { testsApi } from '../api/tests-api'
import { testQueryKeys } from '../utils/query-keys'

type UseTestQuestionsParams = {
  organizationId: string
  testId: string
}

/** An online test's questions for its setters, and whether a student's start has locked them */
export function useTestQuestions({ organizationId, testId }: UseTestQuestionsParams) {
  return useQuery({
    queryKey: testQueryKeys.questions({ organizationId, testId }),
    queryFn: () => testsApi.listQuestions({ organizationId, testId }),
  })
}
