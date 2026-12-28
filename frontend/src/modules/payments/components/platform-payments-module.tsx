import { Wallet } from 'lucide-react'
import type { PlatformPaymentsSummary } from '@shigjetademy/shared/payments'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { LoadError } from '#/components/LoadError'
import { SectionCard } from '#/components/SectionCard'
import { SkeletonRows } from '#/components/SkeletonRows'
import { formatMoney } from '#/lib/payment-terms'
import { usePlatformPaymentsSummary } from '../hooks/use-payments-summary'
import { PaymentTotalsView } from './payment-totals'
import { TransactionsSection } from './transactions-section'
import { createDateFormat, useMessages } from '#/lib/i18n'
import { platformPaymentsModuleMessages } from './platform-payments-module.messages'

/** Payments for the platform admin: everything processed, Shigjetademy's fee, what is owed to institutions, each institution's share and every transaction */
export function PlatformPaymentsModule() {
  const m = useMessages(platformPaymentsModuleMessages)
  const summary = usePlatformPaymentsSummary()

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={Wallet} title={m.payments} subtitle={m.moneyProcessedAcrossShigjetademy} />
      <div className="grid gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        {summary.status === 'error' ? <LoadError what={m.paymentTotals} onRetry={() => void summary.refetch()} /> : null}
        {summary.data ? <PaymentTotalsView totals={summary.data.totals} payableLabel={m.owedToInstitutions} /> : null}
        {summary.data ? (
          <SectionCard title={m.byMonth}>
            <p className="px-5 pt-4 text-[0.93rem] text-ink-3">{m.byMonthHint}</p>
            <MonthBreakdown months={summary.data.months} />
          </SectionCard>
        ) : null}
        {summary.data ? (
          <SectionCard title={m.byInstitution}>
            <InstitutionBreakdown organizations={summary.data.organizations} />
          </SectionCard>
        ) : summary.status === 'pending' ? (
          <SkeletonRows />
        ) : null}
        <section aria-labelledby="platform-transactions">
          <h2 id="platform-transactions" className="mb-2.5 text-[1.15rem] font-[650]">
            {m.transactions}
          </h2>
          <TransactionsSection organizationId={null} />
        </section>
      </div>
    </div>
  )
}

interface MonthBreakdownProps {
  months: PlatformPaymentsSummary['months']
}

const MONTH_FORMAT = { month: 'long', year: 'numeric', timeZone: 'UTC' } as const satisfies Intl.DateTimeFormatOptions

/** Each of the last months on its own row: what came in, what went back, and Shigjetademy's commission; a quiet month shows dashes */
function MonthBreakdown({ months }: MonthBreakdownProps) {
  const m = useMessages(platformPaymentsModuleMessages)
  const monthFormat = createDateFormat(MONTH_FORMAT)
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse" aria-label={m.commissionByMonth}>
        <thead className="border-b border-rule">
          <tr>
            <th scope="col" className="px-5 py-3 text-left text-[0.87rem] font-[650] text-ink-3">
              {m.month}
            </th>
            {[m.collected, m.refunded, m.platformFee].map((heading) => (
              <th key={heading} scope="col" className="px-5 py-3 text-right text-[0.87rem] font-[650] text-ink-3">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {months.flatMap(({ month, totals }) => {
            const label = monthFormat.format(new Date(`${month}-01T00:00:00.000Z`))
            if (totals.length === 0) {
              return [
                <tr key={month} className="border-b border-rule text-ink-3 last:border-b-0">
                  <td className="px-5 py-3">{label}</td>
                  <td className="px-5 py-3 text-right" aria-label="0">
                    –
                  </td>
                  <td className="px-5 py-3 text-right" aria-label="0">
                    –
                  </td>
                  <td className="px-5 py-3 text-right" aria-label="0">
                    –
                  </td>
                </tr>,
              ]
            }
            return totals.map((row) => (
              <tr key={`${month}-${row.currency}`} className="border-b border-rule last:border-b-0">
                <td className="px-5 py-3">{label}</td>
                <td className="tabular px-5 py-3 text-right">{formatMoney({ minor: row.collected_minor, currency: row.currency })}</td>
                <td className="tabular px-5 py-3 text-right">{formatMoney({ minor: row.refunded_minor, currency: row.currency })}</td>
                <td className="tabular px-5 py-3 text-right font-semibold">{formatMoney({ minor: row.fee_minor, currency: row.currency })}</td>
              </tr>
            ))
          })}
        </tbody>
      </table>
    </div>
  )
}

interface InstitutionBreakdownProps {
  organizations: PlatformPaymentsSummary['organizations']
}

function InstitutionBreakdown({ organizations }: InstitutionBreakdownProps) {
  const m = useMessages(platformPaymentsModuleMessages)
  if (organizations.length === 0) return <p className="px-5 py-4 text-ink-2">{m.noInstitutionHasBeen}</p>
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse" aria-label={m.commissionByInstitution}>
        <thead className="border-b border-rule">
          <tr>
            <th scope="col" className="px-5 py-3 text-left text-[0.87rem] font-[650] text-ink-3">
              {m.institution}
            </th>
            {[m.collected, m.refunded, m.platformFee, m.owedToInstitution].map((heading) => (
              <th key={heading} scope="col" className="px-5 py-3 text-right text-[0.87rem] font-[650] text-ink-3">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {organizations.flatMap(({ organization, totals }) =>
            totals.map((row) => (
              <tr key={`${organization.id}-${row.currency}`} className="border-b border-rule last:border-b-0">
                <td className="px-5 py-3.5">{organization.name}</td>
                <td className="tabular px-5 py-3.5 text-right">{formatMoney({ minor: row.collected_minor, currency: row.currency })}</td>
                <td className="tabular px-5 py-3.5 text-right">{formatMoney({ minor: row.refunded_minor, currency: row.currency })}</td>
                <td className="tabular px-5 py-3.5 text-right">{formatMoney({ minor: row.fee_minor, currency: row.currency })}</td>
                <td className="tabular px-5 py-3.5 text-right">{formatMoney({ minor: row.payable_minor, currency: row.currency })}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  )
}
