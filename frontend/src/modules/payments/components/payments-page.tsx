import { useState } from 'react'
import { Wallet } from 'lucide-react'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { LoadError } from '#/components/LoadError'
import { usePaymentsSummary } from '../hooks/use-payments-summary'
import { PaymentTotalsView } from './payment-totals'
import { CreditStudents } from './credit-students'
import { OverdueStudents } from './overdue-students'
import { UnderlineTabs } from './underline-tabs'
import { StaffInvoices } from './staff-invoices'
import { TransactionsSection } from './transactions-section'
import { useMessages, localized } from '#/lib/i18n'
import { paymentsPageMessages } from './payments-page.messages'

interface PaymentsPageProps {
  organizationId: string
  organizationName: string
}

const SECTIONS = ['transactions', 'invoices', 'overdue', 'credit'] as const

type Section = (typeof SECTIONS)[number]

const SECTION_LABELS = localized({
  en: { transactions: 'Transactions', invoices: 'Invoices', overdue: 'Overdue', credit: 'Credit' } satisfies Record<Section, string>,
  sq: { transactions: 'Transaksionet', invoices: 'Faturat', overdue: 'Me vonesë', credit: 'Kredia' },
})

/** The institution's payments: what it collected, the platform's 3% fee and what it is owed, then every transaction and invoice, with refunds */
export function PaymentsPage({ organizationId, organizationName }: PaymentsPageProps) {
  const m = useMessages(paymentsPageMessages)
  const summary = usePaymentsSummary(organizationId)
  const [section, setSection] = useState<Section>('transactions')

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={Wallet} title={m.payments} subtitle={organizationName} />
      <div className="grid gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        {summary.status === 'error' ? <LoadError what={m.paymentTotals} onRetry={() => void summary.refetch()} /> : null}
        {summary.data ? <PaymentTotalsView totals={summary.data.totals} payableLabel={m.owedToYou} /> : null}
        <UnderlineTabs label={m.paymentsSections} tabs={SECTIONS} labels={SECTION_LABELS} current={section} onChange={setSection} />
        <PaymentsSection section={section} organizationId={organizationId} />
      </div>
    </div>
  )
}

interface PaymentsSectionProps {
  section: Section
  organizationId: string
}

function PaymentsSection({ section, organizationId }: PaymentsSectionProps) {
  switch (section) {
    case 'transactions':
      return <TransactionsSection organizationId={organizationId} />
    case 'invoices':
      return <StaffInvoices organizationId={organizationId} />
    case 'overdue':
      return <OverdueStudents organizationId={organizationId} />
    case 'credit':
      return <CreditStudents organizationId={organizationId} />
    default: {
      const unhandled: never = section
      throw new Error(`Unknown payments section: ${String(unhandled)}`)
    }
  }
}
