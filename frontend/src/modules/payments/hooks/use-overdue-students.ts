import { useQuery } from '@tanstack/react-query'
import { paymentsApi } from '../api/payments-api'
import { paymentQueryKeys } from '../utils/query-keys'

/** Students with an overdue invoice, in their grace period or suspended, for the staff who manage payments */
export function useOverdueStudents(organizationId: string) {
  return useQuery({ queryKey: paymentQueryKeys.overdueStudents(organizationId), queryFn: () => paymentsApi.listOverdueStudents(organizationId) })
}
