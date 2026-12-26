import { useId } from 'react'
import { Receipt } from 'lucide-react'
import type { Invoice } from '@shigjetademy/shared/payments'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useMyInvoices } from '../hooks/use-my-invoices'
import { splitInvoices } from '../utils/invoice-sections'
import { InvoiceItem } from './invoice-item'
import { PaymentAccessNotice } from './payment-access-notice'
import { useMessages } from '#/lib/i18n'
import { myInvoicesMessages } from './my-invoices.messages'

interface MyInvoicesProps {
  organizationId: string
}

/** A student's invoices, or a linked child's inside the learning provider: To pay first and the history under it */
export function MyInvoices({ organizationId }: MyInvoicesProps) {
  const m = useMessages(myInvoicesMessages)
  const invoices = useMyInvoices(organizationId)

  if (invoices.status === 'error') return <LoadError what="payments" onRetry={() => void invoices.refetch()} />
  if (!invoices.data) return <SkeletonRows />
  if (invoices.data.length === 0) return <EmptyMessage icon={Receipt} title={m.noPaymentsYet} text={m.invoicesForCoursesThat} />
  const { toPay, history } = splitInvoices(invoices.data)
  return (
    <div className="grid gap-6 px-[clamp(20px,3.4vw,44px)] pb-10">
      <PaymentAccessNotice organizationId={organizationId} isConfirming={invoices.data.some((invoice) => invoice.has_pending_payment)} />
      <InvoiceSection organizationId={organizationId} title={m.toPay} emptyText={m.nothingToPayRight} invoices={toPay} />
      <InvoiceSection organizationId={organizationId} title={m.history} emptyText={m.noPaymentsMadeYet} invoices={history} />
    </div>
  )
}

interface InvoiceSectionProps {
  organizationId: string
  title: string
  emptyText: string
  invoices: Invoice[]
}

function InvoiceSection({ organizationId, title, emptyText, invoices }: InvoiceSectionProps) {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="mb-2.5 font-data text-[0.84rem] tracking-[0.06em] text-ink-2 uppercase">
        {title}
      </h2>
      {invoices.length === 0 ? (
        <p className="rounded-card border border-rule px-5 py-4 text-ink-2">{emptyText}</p>
      ) : (
        <ul className="rounded-card border border-rule">
          {invoices.map((invoice) => (
            <InvoiceItem key={invoice.id} organizationId={organizationId} invoice={invoice} />
          ))}
        </ul>
      )}
    </section>
  )
}
