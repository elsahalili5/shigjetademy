import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { myTeachingApi } from '../api/my-teaching-api'

type UseMyPerformanceParams = {
  organizationId: string
  termId: string | null
}

/** The lecturer's own teaching in one term; the last term's numbers stay up while another loads */
export function useMyPerformance({ organizationId, termId }: UseMyPerformanceParams) {
  return useQuery({
    queryKey: ['organizations', organizationId, 'me', 'lecturer', 'performance', termId] as const,
    queryFn: () => myTeachingApi.getPerformance({ organizationId, termId }),
    placeholderData: keepPreviousData,
  })
}
