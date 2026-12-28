import { useQuery } from '@tanstack/react-query'
import { performanceApi } from '../api/performance-api'
import { performanceQueryKeys } from '../utils/query-keys'

/** The student's groups the viewer reports on, and which have an issued certificate */
export function useCertificateStatuses({ organizationId, studentId }: { organizationId: string; studentId: string }) {
  return useQuery({
    queryKey: performanceQueryKeys.certificateStatuses({ organizationId, studentId }),
    queryFn: () => performanceApi.listCertificateStatuses({ organizationId, studentId }),
  })
}
