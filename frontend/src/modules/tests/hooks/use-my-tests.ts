import { useQuery } from '@tanstack/react-query'
import { useLearningChild } from '#/lib/learning-child'
import { testsApi } from '../api/tests-api'
import { testQueryKeys } from '../utils/query-keys'

/** The student's tests across all their groups, soonest first, with their own results; a guardian reading as a child gets that child's */
export function useMyTests(organizationId: string) {
  const studentId = useLearningChild()
  return useQuery({
    queryKey: testQueryKeys.mine({ organizationId, studentId }),
    queryFn: () => testsApi.listMine({ organizationId, studentId }),
  })
}
