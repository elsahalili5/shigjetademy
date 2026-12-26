import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js'
import { X } from 'lucide-react'
import { getStripe } from '../utils/stripe-loader'
import { useMessages } from '#/lib/i18n'
import { embeddedCheckoutDialogMessages } from './embedded-checkout-dialog.messages'

interface EmbeddedCheckoutDialogProps {
  description: string
  clientSecret: string
  /** The form says the payment went through; the invoice itself turns Paid when the provider confirms it to the server */
  onComplete: () => void
  onClose: () => void
}

/** Stripe's payment form inside our own page. The card details go from the form straight to Stripe and never touch our server. */
export function EmbeddedCheckoutDialog({ description, clientSecret, onComplete, onClose }: EmbeddedCheckoutDialogProps) {
  const m = useMessages(embeddedCheckoutDialogMessages)
  const stripe = getStripe()

  return (
    <dialog
      // Opens as a modal the moment it appears; closing it (Escape or the button) unmounts it
      ref={(node) => {
        if (node && !node.open) node.showModal()
      }}
      aria-label={m.payFor({ description })}
      onClose={onClose}
      className="m-auto max-h-[min(94svh,860px)] w-[min(100%-32px,520px)] overflow-y-auto rounded-panel bg-white p-0 text-ink shadow-card backdrop:bg-navy/50 backdrop:backdrop-blur-[2px]"
    >
      <header className="flex items-start justify-between gap-4 border-b border-rule px-6 pt-5 pb-4">
        <div>
          <h2 className="text-[1.3rem] font-[680] tracking-[-0.02em]">{m.paySecurely}</h2>
          <p className="mt-0.5 text-[0.95rem] text-ink-2">{description}</p>
        </div>
        <button type="button" className="grid size-10 flex-none place-items-center rounded-full text-ink-3 hover:bg-mist hover:text-ink" onClick={onClose} aria-label={m.closePayment}>
          <X size={20} strokeWidth={2} aria-hidden="true" />
        </button>
      </header>
      <div className="p-4">
        {stripe ? (
          <EmbeddedCheckoutProvider stripe={stripe} options={{ clientSecret, onComplete }}>
            <EmbeddedCheckout />
          </EmbeddedCheckoutProvider>
        ) : (
          <p role="alert" className="rounded-xl bg-coral-wash px-3.5 py-3 font-[550] text-coral-deep">
            {m.cardPaymentsArenT}
          </p>
        )}
      </div>
    </dialog>
  )
}
