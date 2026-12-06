import { useQuery } from '@tanstack/react-query'
import { useLearningChild } from '#/lib/learning-child'
import { paymentsApi } from '../api/payments-api'
import { paymentQueryKeys } from '../utils/query-keys'

/** How often to look again while a payment is being confirmed, so an invoice turns Paid without a reload */
const CONFIRMING_REFETCH_MS = 3000

/** The student's invoices, newest first; a guardian reading as a linked child gets that child's */
export function useMyInvoices(organizationId: string) {
  const studentId = useLearningChild()
  return useQuery({
    queryKey: paymentQueryKeys.mine({ organizationId, studentId }),
    queryFn: () => paymentsApi.listMine({ organizationId, studentId }),
    refetchInterval: (query) => (query.state.data?.some((invoice) => invoice.has_pending_payment) ? CONFIRMING_REFETCH_MS : false),
  })
}
