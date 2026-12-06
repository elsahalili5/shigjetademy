import { useQuery } from '@tanstack/react-query'
import { paymentsApi } from '../api/payments-api'
import { paymentQueryKeys } from '../utils/query-keys'

/** What the institution collected, gave back and kept, with the platform's fee and what it is owed */
export function usePaymentsSummary(organizationId: string) {
  return useQuery({ queryKey: paymentQueryKeys.summary(organizationId), queryFn: () => paymentsApi.getSummary(organizationId) })
}

/** The same for the whole platform, with every institution's share, for platform admins */
export function usePlatformPaymentsSummary() {
  return useQuery({ queryKey: paymentQueryKeys.platformSummary, queryFn: () => paymentsApi.getPlatformSummary() })
}
