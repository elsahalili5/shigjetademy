import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { lecturersApi } from '../api/lecturers-api'
import { lecturersQueryKey } from './use-lecturers'

type UseLecturerPerformanceParams = {
  organizationId: string
  lecturerId: string
  termId: string | null
}

/** A lecturer's teaching in one term, for staff; the last term's numbers stay up while another loads */
export function useLecturerPerformance({ organizationId, lecturerId, termId }: UseLecturerPerformanceParams) {
  return useQuery({
    queryKey: [...lecturersQueryKey(organizationId), lecturerId, 'performance', termId] as const,
    queryFn: () => lecturersApi.getPerformance({ organizationId, lecturerId, termId }),
    placeholderData: keepPreviousData,
  })
}
