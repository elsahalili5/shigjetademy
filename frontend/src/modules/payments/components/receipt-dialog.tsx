import type { ReactNode, RefObject } from 'react'
import { Printer, X } from 'lucide-react'
import type { Invoice } from '@shigjetademy/shared/payments'
import { formatMoney } from '#/lib/payment-terms'
import { useFormatDate } from '#/lib/use-format-date'
import { getReceiptNumber } from '../utils/receipt-number'
import { useMessages } from '#/lib/i18n'
import { receiptDialogMessages } from './receipt-dialog.messages'

interface ReceiptDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>
  organizationName: string
  invoice: Invoice
}

/** A receipt for a paid invoice: who paid for what, how much, when, and anything given back. Printing shows only the receipt. */
export function ReceiptDialog({ dialogRef, organizationName, invoice }: ReceiptDialogProps) {
  const m = useMessages(receiptDialogMessages)
  const formatDate = useFormatDate()
  const handleClose = () => dialogRef.current?.close()
  const amount = formatMoney({ minor: invoice.amount_minor, currency: invoice.currency })

  return (
    <dialog ref={dialogRef} data-receipt aria-label={m.receipt} className="m-auto w-[min(100%-32px,520px)] rounded-panel bg-white p-0 text-ink shadow-card backdrop:bg-navy/50">
      <div className="grid gap-5 p-6">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[1.45rem] font-[680] tracking-[-0.02em]">{m.receipt}</h2>
            <p className="text-ink-2">{organizationName}</p>
          </div>
          <button type="button" className="grid size-10 flex-none place-items-center rounded-full text-ink-3 hover:bg-mist hover:text-ink print:hidden" onClick={handleClose} aria-label={m.closeReceipt}>
            <X size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </header>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5">
          <ReceiptLine term={m.receiptNumber}>{getReceiptNumber(invoice.id)}</ReceiptLine>
          <ReceiptLine term={m.student}>
            {invoice.student.first_name} {invoice.student.last_name}
          </ReceiptLine>
          <ReceiptLine term={m.for}>{invoice.description}</ReceiptLine>
          <ReceiptLine term={m.paidOn}>{invoice.paid_at ? formatDate(invoice.paid_at) : '—'}</ReceiptLine>
          <ReceiptLine term={m.amountPaid}>
            <strong>{amount}</strong>
          </ReceiptLine>
          {invoice.refunded_minor > 0 ? <ReceiptLine term={m.refunded}>{formatMoney({ minor: invoice.refunded_minor, currency: invoice.currency })}</ReceiptLine> : null}
        </dl>
        <button type="button" className="button button--primary min-h-11 w-fit px-5 print:hidden" onClick={() => window.print()}>
          <Printer size={17} strokeWidth={1.9} aria-hidden="true" />
          {m.print}
        </button>
      </div>
    </dialog>
  )
}

interface ReceiptLineProps {
  term: string
  children: ReactNode
}

function ReceiptLine({ term, children }: ReceiptLineProps) {
  return (
    <>
      <dt className="text-ink-2">{term}</dt>
      <dd className="tabular">{children}</dd>
    </>
  )
}
