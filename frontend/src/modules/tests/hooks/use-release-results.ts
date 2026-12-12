import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Test } from '@shigjetademy/shared/tests'
import { testsApi } from '../api/tests-api'
import { testQueryKeys } from '../utils/query-keys'

type UseReleaseResultsParams = {
  organizationId: string
  testId: string
}

/** Releases an online test's results to its students and the gradebook, and puts the released sheet into the cache */
export function useReleaseResults({ organizationId, testId }: UseReleaseResultsParams) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => testsApi.release({ organizationId, testId }),
    onSuccess: (sheet) => {
      queryClient.setQueryData(testQueryKeys.sheet({ organizationId, testId }), sheet)
      queryClient.setQueryData<Test[]>(testQueryKeys.list({ organizationId, groupId: sheet.group.id }), (tests) => tests?.map((test) => (test.id === testId ? { ...test, released_at: sheet.released_at } : test)))
    },
  })
}
