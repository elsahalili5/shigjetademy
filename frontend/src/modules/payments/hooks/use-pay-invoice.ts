import { useMutation } from '@tanstack/react-query'
import { useLearningChild } from '#/lib/learning-child'
import { paymentsApi } from '../api/payments-api'

/** Starts a payment and returns where to send the payer. The invoice is only marked paid when the provider confirms it to the server, never from this page. */
export function usePayInvoice(organizationId: string) {
  const studentId = useLearningChild()
  return useMutation({ mutationFn: (invoiceId: string) => paymentsApi.startCheckout({ organizationId, studentId, invoiceId }) })
}
