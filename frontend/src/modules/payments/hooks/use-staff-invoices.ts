import { useQuery } from '@tanstack/react-query'
import type { InvoiceStatus } from '@shigjetademy/shared/payments'
import { paymentsApi } from '../api/payments-api'
import { paymentQueryKeys } from '../utils/query-keys'

type UseStaffInvoicesParams = {
  organizationId: string
  status: InvoiceStatus
}

/** The organization's invoices in one status, for the staff who manage payments */
export function useStaffInvoices({ organizationId, status }: UseStaffInvoicesParams) {
  return useQuery({ queryKey: paymentQueryKeys.invoices({ organizationId, status }), queryFn: () => paymentsApi.listForStaff({ organizationId, status }) })
}
