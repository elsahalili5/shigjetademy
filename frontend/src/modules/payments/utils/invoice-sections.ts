import type { Invoice } from '@shigjetademy/shared/payments'

/** Open invoices first, the ones already settled or voided under them */
export const splitInvoices = (invoices: Invoice[]) => ({
  toPay: invoices.filter((invoice) => invoice.status === 'OPEN'),
  history: invoices.filter((invoice) => invoice.status !== 'OPEN'),
})
