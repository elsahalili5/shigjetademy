import { apiClient } from '#/api/client'
import type { CheckoutSession, Invoice, InvoiceStatus, PaymentsSummary, PaymentTransaction, PlatformPaymentsSummary } from '@shigjetademy/shared/payments'

type InvoicesParams = {
  organizationId: string
  /** A guardian paying as their linked child */
  studentId: string | null
}

type CheckoutParams = InvoicesParams & {
  invoiceId: string
}

const getBase = ({ organizationId, studentId }: InvoicesParams) => `/organizations/${organizationId}/me${studentId ? `/children/${studentId}` : ''}/invoices`

type StaffInvoicesParams = {
  organizationId: string
  status: InvoiceStatus
}

type InvoiceActionParams = {
  organizationId: string
  invoiceId: string
}

type RefundParams = InvoiceActionParams & {
  /** Left out for everything still refundable */
  amountMinor?: number
  reason?: string
}

type TransactionsParams = {
  /** Null for the platform's own books */
  organizationId: string | null
  /** Only entries older than this, to read the next page */
  before?: string
}

type RefundResult = {
  id: string
  amount_minor: number
  refunded_minor: number
}

export const paymentsApi = {
  listMine: (params: InvoicesParams) => apiClient.get<Invoice[]>(getBase(params)),
  startCheckout: ({ invoiceId, ...params }: CheckoutParams) => apiClient.post<CheckoutSession>(`${getBase(params)}/${invoiceId}/checkout`),
  listForStaff: ({ organizationId, status }: StaffInvoicesParams) => apiClient.get<Invoice[]>(`/organizations/${organizationId}/invoices`, { params: { status } }),
  voidInvoice: ({ organizationId, invoiceId }: InvoiceActionParams) => apiClient.post<Invoice>(`/organizations/${organizationId}/invoices/${invoiceId}/void`),
  refundInvoice: ({ organizationId, invoiceId, amountMinor, reason }: RefundParams) =>
    apiClient.post<RefundResult>(`/organizations/${organizationId}/invoices/${invoiceId}/refund`, { amount_minor: amountMinor, reason }),
  getSummary: (organizationId: string) => apiClient.get<PaymentsSummary>(`/organizations/${organizationId}/payments/summary`),
  getPlatformSummary: () => apiClient.get<PlatformPaymentsSummary>('/platform/payments/summary'),
  listTransactions: ({ organizationId, before }: TransactionsParams) =>
    apiClient.get<PaymentTransaction[]>(organizationId ? `/organizations/${organizationId}/payments/transactions` : '/platform/payments/transactions', { params: { before } }),
}
