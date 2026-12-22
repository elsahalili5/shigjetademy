import { useQuery } from '@tanstack/react-query'
import { useLearningChild } from '#/lib/learning-child'
import { paymentsApi } from '../api/payments-api'
import { paymentQueryKeys } from '../utils/query-keys'

/** How often to look again while access is suspended or a payment is being confirmed, so the status changes without a reload */
const CONFIRMING_REFETCH_MS = 5000

type UseStudentAccessParams = {
  organizationId: string
  /** A payment was started and is not confirmed yet */
  isConfirming?: boolean
}

/** Whether the student's access is suspended for an overdue payment, and what they owe; a guardian reading as a linked child gets that child's */
export function useStudentAccess({ organizationId, isConfirming = false }: UseStudentAccessParams) {
  const studentId = useLearningChild()
  return useQuery({
    queryKey: paymentQueryKeys.access({ organizationId, studentId }),
    queryFn: () => paymentsApi.getAccess({ organizationId, studentId }),
    refetchInterval: (query) => (isConfirming || query.state.data?.status === 'SUSPENDED' ? CONFIRMING_REFETCH_MS : false),
  })
}
