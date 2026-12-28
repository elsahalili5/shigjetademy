import { useState } from 'react'
import type { FormEvent, RefObject } from 'react'
import type { Invoice } from '@shigjetademy/shared/payments'
import { fromMinorUnits, toMinorUnits } from '@shigjetademy/shared/money'
import { isApiError } from '#/api/client'
import { FormAlert } from '#/components/FormAlert'
import { FormDialog } from '#/components/FormDialog'
import { FormDialogFooter } from '#/components/FormDialogFooter'
import { formatMoney } from '#/lib/payment-terms'
import { useRefundInvoice } from '../hooks/use-invoice-actions'
import { useMessages, localized } from '#/lib/i18n'
import { refundDialogMessages } from './refund-dialog.messages'

interface RefundDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>
  organizationId: string
  invoice: Invoice
}

const FALLBACK = localized({ en: { error: 'We couldn’t refund this payment. Try again in a moment.' }, sq: { error: 'Nuk mundëm ta rimbursonim këtë pagesë. Provoni përsëri pas pak.' } })

/** Gives money back for a paid invoice: all that is left by default, or an amount; the platform fee is reversed in proportion */
export function RefundDialog({ dialogRef, organizationId, invoice }: RefundDialogProps) {
  const m = useMessages(refundDialogMessages)
  const refund = useRefundInvoice(organizationId)
  const refundableMinor = invoice.refundable_minor
  const [amount, setAmount] = useState(fromMinorUnits(refundableMinor))
  const [reason, setReason] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  const handleClose = () => dialogRef.current?.close()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const amountMinor = toMinorUnits(amount)
    if (amountMinor === null || amountMinor < 1 || amountMinor > refundableMinor) {
      setFormError(m.amountBetween({ min: formatMoney({ minor: 1, currency: invoice.currency }), max: formatMoney({ minor: refundableMinor, currency: invoice.currency }) }))
      return
    }
    setFormError(null)
    refund.mutate(
      { invoiceId: invoice.id, amountMinor, reason: reason.trim() || undefined },
      {
        onSuccess: handleClose,
        onError: (error) => setFormError(isApiError(error) ? (error.response?.data?.error ?? FALLBACK.error) : FALLBACK.error),
      },
    )
  }

  return (
    <FormDialog dialogRef={dialogRef} title={m.refundPayment} subtitle={`${invoice.description} · ${invoice.student.first_name} ${invoice.student.last_name}`} onClose={handleClose}>
      <form className="flex min-h-0 flex-col" onSubmit={handleSubmit} noValidate>
        <div className="grid gap-4 overflow-y-auto px-6 py-5">
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        <p className="text-ink-2">
          {m.refundable({ paid: formatMoney({ minor: invoice.amount_minor - invoice.credit_minor, currency: invoice.currency }), left: formatMoney({ minor: refundableMinor, currency: invoice.currency }) })}
        </p>
        <label className="grid gap-1.5 font-semibold">
          Amount to refund ({invoice.currency})
          <input className="min-h-11 rounded-xl border border-rule px-3.5 font-normal" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} />
        </label>
        <label className="grid gap-1.5 font-semibold">
          Reason (optional)
          <input className="min-h-11 rounded-xl border border-rule px-3.5 font-normal" maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
        </label>
        </div>
        <FormDialogFooter submitLabel={m.refund} isPending={refund.isPending} onCancel={handleClose} />
      </form>
    </FormDialog>
  )
}
