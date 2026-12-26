import { useQuery } from '@tanstack/react-query'
import { performanceApi } from '../api/performance-api'
import { performanceQueryKeys } from '../utils/query-keys'

type UseCertificateParams = {
  organizationId: string
  studentId: string
  /** Null until a group is picked */
  groupId: string | null
}

/** A certificate that the student completed one of their groups' courses */
export function useCertificate({ organizationId, studentId, groupId }: UseCertificateParams) {
  return useQuery({
    queryKey: performanceQueryKeys.certificate({ organizationId, studentId, groupId: groupId ?? '' }),
    queryFn: () => performanceApi.getCertificate({ organizationId, studentId, groupId: groupId ?? '' }),
    enabled: !!groupId,
  })
}
