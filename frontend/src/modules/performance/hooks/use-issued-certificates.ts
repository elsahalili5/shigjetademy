import { useQuery } from '@tanstack/react-query'
import { useLearningChild } from '#/lib/learning-child'
import { performanceApi } from '../api/performance-api'
import { performanceQueryKeys } from '../utils/query-keys'

/** The certificates the school issued to the student, or to a guardian's linked child, newest first */
export function useIssuedCertificates(organizationId: string) {
  const studentId = useLearningChild()
  return useQuery({
    queryKey: performanceQueryKeys.issuedCertificates({ organizationId, studentId }),
    queryFn: () => performanceApi.listIssuedCertificates({ organizationId, studentId }),
  })
}
