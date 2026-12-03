import { apiClient } from '#/api/client'
import type { CheckoutSession, Invoice } from '@shigjetademy/shared/payments'

type InvoicesParams = {
  organizationId: string
  /** A guardian paying as their linked child */
  studentId: string | null
}

type CheckoutParams = InvoicesParams & {
  invoiceId: string
}

const getBase = ({ organizationId, studentId }: InvoicesParams) => `/organizations/${organizationId}/me${studentId ? `/children/${studentId}` : ''}/invoices`

export const paymentsApi = {
  listMine: (params: InvoicesParams) => apiClient.get<Invoice[]>(getBase(params)),
  startCheckout: ({ invoiceId, ...params }: CheckoutParams) => apiClient.post<CheckoutSession>(`${getBase(params)}/${invoiceId}/checkout`),
}
