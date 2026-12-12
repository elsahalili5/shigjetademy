import { useQuery } from '@tanstack/react-query'
import { testsApi } from '../api/tests-api'
import { testQueryKeys } from '../utils/query-keys'

type UseAttemptReviewParams = {
  organizationId: string
  testId: string
  studentId: string
}

/** One student's attempt for the test's setters: every question, the correct options and the student's answers */
export function useAttemptReview({ organizationId, testId, studentId }: UseAttemptReviewParams) {
  return useQuery({
    queryKey: testQueryKeys.review({ organizationId, testId, studentId }),
    queryFn: () => testsApi.reviewAttempt({ organizationId, testId, studentId }),
  })
}
