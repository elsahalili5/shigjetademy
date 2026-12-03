import { useState } from 'react'
import { isApiError } from '#/api/client'
import { usePayInvoice } from '../hooks/use-pay-invoice'
import { goToCheckout } from '../utils/go-to-checkout'
import { EmbeddedCheckoutDialog } from './embedded-checkout-dialog'

interface PayInvoiceButtonProps {
  organizationId: string
  invoiceId: string
  description: string
}

const FALLBACK_ERROR = 'We couldn’t start the payment. Try again in a moment.'

/** Sends the payer to the provider's secure page. Nothing is marked paid here: the invoice changes only when the provider confirms to the server. */
export function PayInvoiceButton({ organizationId, invoiceId, description }: PayInvoiceButtonProps) {
  const pay = usePayInvoice(organizationId)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [isPaid, setIsPaid] = useState(false)

  const handlePay = () => {
    pay.mutate(invoiceId, {
      onSuccess: (session) => {
        // A provider that shows its form inside our page hands back a secret for it; any other sends the payer to its own page
        if (session.client_secret) setClientSecret(session.client_secret)
        else if (session.url) goToCheckout(session.url)
      },
    })
  }

  const handleCloseForm = () => setClientSecret(null)

  const handleFormComplete = () => {
    setIsPaid(true)
    setClientSecret(null)
  }

  const errorMessage = isApiError(pay.error) ? (pay.error.response?.data?.error ?? FALLBACK_ERROR) : pay.error ? FALLBACK_ERROR : null

  return (
    <div className="grid justify-items-end gap-1">
      <button type="button" className="button button--primary min-h-9 px-3.5 text-[0.95rem]" aria-label={`Pay ${description}`} disabled={pay.isPending || isPaid} onClick={handlePay}>
        {pay.isPending ? 'Opening payment…' : isPaid ? 'Confirming payment…' : 'Pay now'}
      </button>
      {clientSecret ? <EmbeddedCheckoutDialog description={description} clientSecret={clientSecret} onComplete={handleFormComplete} onClose={handleCloseForm} /> : null}
      {errorMessage ? (
        <p role="alert" className="max-w-[28ch] text-right text-[0.88rem] text-kraft-ink">
          {errorMessage}
        </p>
      ) : null}
    </div>
  )
}
