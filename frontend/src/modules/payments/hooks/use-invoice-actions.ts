import { useMutation, useQueryClient } from '@tanstack/react-query'
import { paymentsApi } from '../api/payments-api'
import { paymentQueryKeys } from '../utils/query-keys'

type RefundInput = {
  invoiceId: string
  /** Left out for everything still refundable */
  amountMinor?: number
  reason?: string
}

/** Refunds a paid invoice; the totals, transactions and invoice lists all change with it, so they are read again */
export function useRefundInvoice(organizationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: RefundInput) => paymentsApi.refundInvoice({ organizationId, ...input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: paymentQueryKeys.staff(organizationId) }),
  })
}

/** Voids an unpaid invoice; it stays on record, marked void */
export function useVoidInvoice(organizationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (invoiceId: string) => paymentsApi.voidInvoice({ organizationId, invoiceId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: paymentQueryKeys.staff(organizationId) }),
  })
}
