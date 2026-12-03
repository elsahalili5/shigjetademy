import { useState } from 'react'
import { Wallet } from 'lucide-react'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { LoadError } from '#/components/LoadError'
import { StatusTabs } from '#/components/StatusTabs'
import { usePaymentsSummary } from '../hooks/use-payments-summary'
import { PaymentTotalsView } from './payment-totals'
import { StaffInvoices } from './staff-invoices'
import { TransactionsSection } from './transactions-section'

interface PaymentsPageProps {
  organizationId: string
  organizationName: string
}

const SECTIONS = ['transactions', 'invoices'] as const

type Section = (typeof SECTIONS)[number]

const SECTION_LABELS = { transactions: 'Transactions', invoices: 'Invoices' } as const satisfies Record<Section, string>

/** The institution's payments: what it collected, the platform's 3% fee and what it is owed, then every transaction and invoice, with refunds */
export function PaymentsPage({ organizationId, organizationName }: PaymentsPageProps) {
  const summary = usePaymentsSummary(organizationId)
  const [section, setSection] = useState<Section>('transactions')

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={Wallet} title="Payments" subtitle={organizationName} />
      <div className="grid gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        {summary.status === 'error' ? <LoadError what="payment totals" onRetry={() => void summary.refetch()} /> : null}
        {summary.data ? <PaymentTotalsView totals={summary.data.totals} payableLabel="Owed to you" /> : null}
        <StatusTabs label="Payments sections" statuses={SECTIONS} labels={SECTION_LABELS} current={section} onChange={setSection} />
        {section === 'transactions' ? <TransactionsSection organizationId={organizationId} /> : <StaffInvoices organizationId={organizationId} />}
      </div>
    </div>
  )
}
