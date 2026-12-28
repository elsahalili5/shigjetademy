import { useRef } from 'react'
import { Receipt } from 'lucide-react'
import type { Invoice } from '@shigjetademy/shared/payments'
import { formatMoney } from '#/lib/payment-terms'
import { useFormatDate, useFormatDay } from '#/lib/use-format-date'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { getCreditNote } from '../utils/credit-note'
import { PayInvoiceButton } from './pay-invoice-button'
import { ReceiptDialog } from './receipt-dialog'
import { useMessages, localized } from '#/lib/i18n'
import { invoiceItemMessages } from './invoice-item.messages'

interface InvoiceItemProps {
  organizationId: string
  invoice: Invoice
}

type InvoiceBadge = { label: string; className: string }

const BADGE_GREEN = 'bg-green-wash text-green-deep'
const BADGE_KRAFT = 'bg-kraft-wash text-kraft-ink'
const BADGE_MUTED = 'bg-mist text-ink-2'

const INVOICE_COPY = localized({
  en: { paid: 'Paid', cancelled: 'Cancelled', started: 'Payment started', overdue: 'Overdue', due: 'Due', refundedFull: 'Refunded in full', refunded: (amount: string) => `${amount} refunded` },
  sq: { paid: 'Paguar', cancelled: 'Anuluar', started: 'Pagesa nisi', overdue: 'Me vonesë', due: 'Në afat', refundedFull: 'Rimbursuar plotësisht', refunded: (amount: string) => `${amount} rimbursuar` },
})

const getBadge = (invoice: Invoice): InvoiceBadge => {
  switch (invoice.status) {
    case 'PAID':
      return { label: INVOICE_COPY.paid, className: BADGE_GREEN }
    case 'VOID':
      return { label: INVOICE_COPY.cancelled, className: BADGE_MUTED }
    case 'OPEN':
      if (invoice.has_pending_payment) return { label: INVOICE_COPY.started, className: BADGE_MUTED }
      return invoice.is_overdue ? { label: INVOICE_COPY.overdue, className: BADGE_KRAFT } : { label: INVOICE_COPY.due, className: BADGE_MUTED }
    default: {
      const unhandled: never = invoice.status
      return unhandled
    }
  }
}

const getRefundNote = (invoice: Invoice) =>
  invoice.refunded_minor >= invoice.amount_minor ? INVOICE_COPY.refundedFull : INVOICE_COPY.refunded(formatMoney({ minor: invoice.refunded_minor, currency: invoice.currency }))

/** One invoice: what it is for, the amount, when it falls due or was paid, and a way to pay while it is open */
export function InvoiceItem({ organizationId, invoice }: InvoiceItemProps) {
  const m = useMessages(invoiceItemMessages)
  const formatDay = useFormatDay()
  const formatDate = useFormatDate()
  const membership = useActiveMembership()
  const receiptRef = useRef<HTMLDialogElement>(null)
  const badge = getBadge(invoice)
  const creditNote = getCreditNote({ invoice, copy: { paidWithCredit: m.paidWithCredit, partlyWithCredit: invoice.status === 'OPEN' ? m.partlyWithCreditOpen : m.partlyWithCredit } })
  // An open invoice can always be paid: a payment started earlier and never finished must not block a new try
  const isPayable = invoice.status === 'OPEN'

  return (
    <li className="flex flex-wrap items-center gap-4 border-b border-rule px-5 py-4 last:border-b-0">
      <span className="grid size-10 flex-none place-items-center rounded-xl bg-green-wash text-green-deep" aria-hidden="true">
        <Receipt size={19} strokeWidth={1.8} />
      </span>
      <div className="grid min-w-0 flex-1 gap-1">
        <h3 className="font-semibold break-words">{invoice.description}</h3>
        <p className="flex flex-wrap gap-x-3 text-[0.93rem] text-ink-2">
          <span>
            {invoice.student.first_name} {invoice.student.last_name}
          </span>
          {invoice.status === 'PAID' && invoice.paid_at ? (
            <span>
              {m.paidOn} <time dateTime={invoice.paid_at}>{formatDate(invoice.paid_at)}</time>
            </span>
          ) : (
            <span>
              {m.dueOn} <time dateTime={invoice.due_date}>{formatDay(invoice.due_date)}</time>
            </span>
          )}
        </p>
        {creditNote ? <p className="text-[0.93rem] text-green-deep">{creditNote}</p> : null}
        {invoice.refunded_minor > 0 ? <p className="text-[0.93rem] text-ink-2">{getRefundNote(invoice)}</p> : null}
      </div>
      <p className="tabular font-semibold">{formatMoney({ minor: invoice.amount_minor, currency: invoice.currency })}</p>
      <span className={`w-fit rounded-full px-2 py-0.5 text-[0.85rem] font-semibold ${badge.className}`}>{badge.label}</span>
      {invoice.status === 'PAID' ? (
        <>
          <button type="button" className="button button--ghost min-h-9 px-3.5 text-[0.95rem]" aria-label={m.receiptFor({ description: invoice.description })} onClick={() => receiptRef.current?.showModal()}>
            {m.receipt}
          </button>
          <ReceiptDialog dialogRef={receiptRef} organizationName={membership?.organization.name ?? ''} invoice={invoice} />
        </>
      ) : null}
      {isPayable ? <PayInvoiceButton organizationId={organizationId} invoiceId={invoice.id} description={invoice.description} /> : null}
    </li>
  )
}
