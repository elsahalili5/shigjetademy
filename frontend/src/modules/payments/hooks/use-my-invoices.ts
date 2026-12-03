import { useQuery } from '@tanstack/react-query'
import { useLearningChild } from '#/lib/learning-child'
import { paymentsApi } from '../api/payments-api'
import { paymentQueryKeys } from '../utils/query-keys'

/** The student's invoices, newest first; a guardian reading as a linked child gets that child's */
export function useMyInvoices(organizationId: string) {
  const studentId = useLearningChild()
  return useQuery({ queryKey: paymentQueryKeys.mine({ organizationId, studentId }), queryFn: () => paymentsApi.listMine({ organizationId, studentId }) })
}
