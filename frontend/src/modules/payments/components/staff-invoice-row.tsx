import { useRef, useState } from 'react'
import type { Invoice } from '@shigjetademy/shared/payments'
import { formatMoney } from '#/lib/payment-terms'
import { useFormatDate, useFormatDay } from '#/lib/use-format-date'
import { useVoidInvoice } from '../hooks/use-invoice-actions'
import { RefundDialog } from './refund-dialog'

interface StaffInvoiceRowProps {
  organizationId: string
  invoice: Invoice
}

/** One invoice for the staff: who owes it, what for, how much, and what can be done with it. An open one can be voided; a paid one refunded. */
export function StaffInvoiceRow({ organizationId, invoice }: StaffInvoiceRowProps) {
  const formatDay = useFormatDay()
  const formatDate = useFormatDate()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const voidInvoice = useVoidInvoice(organizationId)
  const [isConfirmingVoid, setIsConfirmingVoid] = useState(false)
  const isRefundable = invoice.status === 'PAID' && invoice.refunded_minor < invoice.amount_minor

  const handleVoid = () => voidInvoice.mutate(invoice.id, { onSettled: () => setIsConfirmingVoid(false) })

  return (
    <li className="flex flex-wrap items-center gap-4 border-b border-rule px-5 py-4 last:border-b-0">
      <div className="grid min-w-0 flex-1 gap-1">
        <h3 className="font-semibold break-words">{invoice.description}</h3>
        <p className="flex flex-wrap gap-x-3 text-[0.93rem] text-ink-2">
          <span>
            {invoice.student.first_name} {invoice.student.last_name}
          </span>
          {invoice.status === 'PAID' && invoice.paid_at ? (
            <span>
              Paid <time dateTime={invoice.paid_at}>{formatDate(invoice.paid_at)}</time>
            </span>
          ) : (
            <span>
              Due <time dateTime={invoice.due_date}>{formatDay(invoice.due_date)}</time>
              {invoice.is_overdue ? ' · overdue' : ''}
            </span>
          )}
          {invoice.refunded_minor > 0 ? <span>{formatMoney({ minor: invoice.refunded_minor, currency: invoice.currency })} refunded</span> : null}
        </p>
      </div>
      <p className="tabular font-semibold">{formatMoney({ minor: invoice.amount_minor, currency: invoice.currency })}</p>
      {isRefundable ? (
        <>
          <button type="button" className="button button--ghost min-h-9 px-3.5 text-[0.95rem]" aria-label={`Refund ${invoice.description} for ${invoice.student.first_name} ${invoice.student.last_name}`} onClick={() => dialogRef.current?.showModal()}>
            Refund
          </button>
          {/* Keyed by what is left, so the amount opens on it after a part refund */}
          <RefundDialog key={invoice.refunded_minor} dialogRef={dialogRef} organizationId={organizationId} invoice={invoice} />
        </>
      ) : null}
      {invoice.status === 'OPEN' ? (
        isConfirmingVoid ? (
          <span className="flex gap-2">
            <button type="button" className="button button--primary min-h-9 px-3.5 text-[0.95rem]" disabled={voidInvoice.isPending} onClick={handleVoid}>
              Confirm void
            </button>
            <button type="button" className="button button--ghost min-h-9 px-3.5 text-[0.95rem]" onClick={() => setIsConfirmingVoid(false)}>
              Keep
            </button>
          </span>
        ) : (
          <button type="button" className="button button--ghost min-h-9 px-3.5 text-[0.95rem]" aria-label={`Void ${invoice.description} for ${invoice.student.first_name} ${invoice.student.last_name}`} onClick={() => setIsConfirmingVoid(true)}>
            Void
          </button>
        )
      ) : null}
    </li>
  )
}
