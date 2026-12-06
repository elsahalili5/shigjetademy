import { Wallet } from 'lucide-react'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import type { PaymentReturn } from '../utils/payments-search'
import { MyInvoices } from './my-invoices'

interface MyPaymentsPageProps {
  organizationId: string
  organizationName: string
  /** What the provider's page sent the payer back with */
  paymentReturn: PaymentReturn | undefined
}

/** A student's payments: what is due, what they have paid, and a way to pay */
export function MyPaymentsPage({ organizationId, organizationName, paymentReturn }: MyPaymentsPageProps) {
  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={Wallet} title="Payments" subtitle={organizationName} />
      {paymentReturn ? <PaymentReturnNotice paymentReturn={paymentReturn} /> : null}
      <MyInvoices organizationId={organizationId} />
    </div>
  )
}

interface PaymentReturnNoticeProps {
  paymentReturn: PaymentReturn
}

function PaymentReturnNotice({ paymentReturn }: PaymentReturnNoticeProps) {
  const isSuccess = paymentReturn === 'success'
  return (
    <div className="px-[clamp(20px,3.4vw,44px)] pb-4">
      <p role="status" className={`rounded-xl px-4 py-3 font-[550] ${isSuccess ? 'bg-green-wash text-green-deep' : 'bg-kraft-wash text-kraft-ink'}`}>
        {isSuccess ? 'Thanks. Your payment shows as paid as soon as the payment provider confirms it, usually within a minute.' : 'The payment was cancelled and nothing was charged.'}
      </p>
    </div>
  )
}
