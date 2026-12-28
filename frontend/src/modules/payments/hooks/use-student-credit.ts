import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLearningChild } from '#/lib/learning-child'
import { paymentsApi } from '../api/payments-api'
import { paymentQueryKeys } from '../utils/query-keys'

/** The student's own credit, or a linked child's for a guardian */
export function useMyCredit(organizationId: string) {
  const studentId = useLearningChild()
  return useQuery({
    queryKey: paymentQueryKeys.credit({ organizationId, studentId }),
    queryFn: () => paymentsApi.getCredit({ organizationId, studentId }),
  })
}

/** Students with credit left, for the payments staff */
export function useStudentsWithCredit(organizationId: string) {
  return useQuery({
    queryKey: paymentQueryKeys.credits(organizationId),
    queryFn: () => paymentsApi.listStudentsWithCredit(organizationId),
  })
}

/** Gives a student's whole credit back through the payments it came from; the totals, transactions and lists all change with it */
export function useRefundCredit(organizationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (studentId: string) => paymentsApi.refundCredit({ organizationId, studentId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: paymentQueryKeys.staff(organizationId) }),
  })
}
