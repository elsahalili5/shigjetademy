import { useState } from 'react'
import { Receipt } from 'lucide-react'
import { INVOICE_STATUSES } from '@shigjetademy/shared/payments'
import type { InvoiceStatus } from '@shigjetademy/shared/payments'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useStaffInvoices } from '../hooks/use-staff-invoices'
import { FilterChips } from './filter-chips'
import { StaffInvoiceRow } from './staff-invoice-row'
import { useMessages, localized } from '#/lib/i18n'
import { staffInvoicesMessages } from './staff-invoices.messages'

interface StaffInvoicesProps {
  organizationId: string
}

const STATUS_LABELS = localized({
  en: { OPEN: 'Open', PAID: 'Paid', VOID: 'Void' } satisfies Record<InvoiceStatus, string>,
  sq: { OPEN: 'Të hapura', PAID: 'Paguar', VOID: 'Anuluar' },
})

/** Every invoice of the organization by status, with void for open ones and refund for paid ones */
export function StaffInvoices({ organizationId }: StaffInvoicesProps) {
  const m = useMessages(staffInvoicesMessages)
  const [status, setStatus] = useState<InvoiceStatus>('OPEN')
  const invoices = useStaffInvoices({ organizationId, status })

  return (
    <div className="grid gap-4">
      <FilterChips label={m.invoiceStatus} options={INVOICE_STATUSES} labels={STATUS_LABELS} current={status} onChange={setStatus} />
      <InvoiceList organizationId={organizationId} status={status} query={invoices} />
    </div>
  )
}

interface InvoiceListProps {
  organizationId: string
  status: InvoiceStatus
  query: ReturnType<typeof useStaffInvoices>
}

function InvoiceList({ organizationId, status, query }: InvoiceListProps) {
  const m = useMessages(staffInvoicesMessages)
  if (query.status === 'error') return <LoadError what="invoices" onRetry={() => void query.refetch()} />
  if (!query.data) return <SkeletonRows />
  if (query.data.length === 0) return <EmptyMessage icon={Receipt} title={`No ${STATUS_LABELS[status].toLowerCase()} invoices.`} text={m.invoicesAreIssuedWhen} />
  return (
    <ul className="rounded-card border border-rule" aria-label={`${STATUS_LABELS[status]} invoices`}>
      {query.data.map((invoice) => (
        <StaffInvoiceRow key={invoice.id} organizationId={organizationId} invoice={invoice} />
      ))}
    </ul>
  )
}
