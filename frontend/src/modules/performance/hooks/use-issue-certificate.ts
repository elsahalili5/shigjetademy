import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { StaffCertificate, StudentCertificateStatus } from '@shigjetademy/shared/grades'
import { performanceApi } from '../api/performance-api'
import { performanceQueryKeys } from '../utils/query-keys'

type UseIssueCertificateParams = {
  organizationId: string
  studentId: string
  groupId: string
}

/** Issues the certificate to the student; the page shows when it was issued without reading it again */
export function useIssueCertificate({ organizationId, studentId, groupId }: UseIssueCertificateParams) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => performanceApi.issueCertificate({ organizationId, studentId, groupId }),
    onSuccess: ({ issued_at: issuedAt }) => {
      queryClient.setQueryData<StaffCertificate>(performanceQueryKeys.certificate({ organizationId, studentId, groupId }), (certificate) => (certificate ? { ...certificate, issued_at: issuedAt } : certificate))
      queryClient.setQueryData<StudentCertificateStatus[]>(performanceQueryKeys.certificateStatuses({ organizationId, studentId }), (rows) =>
        rows?.map((row) => (row.group.id === groupId ? { ...row, issued_at: issuedAt } : row)),
      )
    },
  })
}
