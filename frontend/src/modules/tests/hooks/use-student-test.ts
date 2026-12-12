import { useQuery } from '@tanstack/react-query'
import { testsApi } from '../api/tests-api'
import { testQueryKeys } from '../utils/query-keys'

type UseStudentTestParams = {
  organizationId: string
  testId: string
}

/** An online test as its student sees it: their attempt once started, their result once released */
export function useStudentTest({ organizationId, testId }: UseStudentTestParams) {
  return useQuery({
    queryKey: testQueryKeys.attempt({ organizationId, testId }),
    queryFn: () => testsApi.getAttempt({ organizationId, testId }),
  })
}
