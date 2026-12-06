import { useInfiniteQuery } from '@tanstack/react-query'
import { TRANSACTIONS_PAGE_SIZE } from '@shigjetademy/shared/payments'
import { paymentsApi } from '../api/payments-api'
import { paymentQueryKeys } from '../utils/query-keys'

/** Payments and refunds, newest first, a page at a time; with no organization, every institution's for the platform */
export function useTransactions(organizationId: string | null) {
  return useInfiniteQuery({
    queryKey: paymentQueryKeys.transactions(organizationId),
    queryFn: ({ pageParam }) => paymentsApi.listTransactions({ organizationId, before: pageParam }),
    initialPageParam: undefined as string | undefined,
    // A short page was the last one
    getNextPageParam: (lastPage) => (lastPage.length < TRANSACTIONS_PAGE_SIZE ? undefined : lastPage.at(-1)?.created_at),
  })
}
