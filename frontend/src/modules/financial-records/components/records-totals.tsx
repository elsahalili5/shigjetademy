import type { RecordTotals } from '@shigjetademy/shared/financial-records'
import { formatMoney } from '#/lib/payment-terms'
import { useMessages } from '#/lib/i18n'
import { recordsTotalsMessages } from './records-totals.messages'

interface RecordsTotalsProps {
  totals: RecordTotals[]
}

/** The period's money at a glance, a row of tiles for each currency */
export function RecordsTotals({ totals }: RecordsTotalsProps) {
  const m = useMessages(recordsTotalsMessages)
  if (totals.length === 0) return <p className="rounded-card border border-rule px-5 py-4 text-ink-2">{m.nothingRecordedInThese}</p>
  return (
    <div className="grid gap-4">
      {totals.map((row) => (
        <section key={row.currency} aria-label={m.totalsIn({ currency: row.currency })}>
          {totals.length > 1 ? <h2 className="mb-2 font-data text-[0.84rem] tracking-[0.06em] text-ink-2 uppercase">{row.currency}</h2> : null}
          <dl className="grid grid-cols-5 gap-3 max-[1100px]:grid-cols-3 max-[700px]:grid-cols-2 max-[420px]:grid-cols-1">
            <Tile label={m.collected} minor={row.collected_minor} currency={row.currency} />
            <Tile label={m.refunded} minor={row.refunded_minor} currency={row.currency} />
            <Tile label={m.platformFee} minor={row.fee_minor} currency={row.currency} />
            <Tile label={m.expenses} minor={row.expenses_minor} currency={row.currency} />
            <Tile label={m.result} minor={row.result_minor} currency={row.currency} isEmphasised />
          </dl>
        </section>
      ))}
    </div>
  )
}

interface TileProps {
  label: string
  minor: number
  currency: string
  isEmphasised?: boolean
}

function Tile({ label, minor, currency, isEmphasised = false }: TileProps) {
  return (
    <div className={`rounded-card border p-5 ${isEmphasised ? 'border-green-deep bg-green-wash' : 'border-rule'}`}>
      <dt className="text-[0.93rem] font-semibold text-ink-2">{label}</dt>
      <dd className="tabular mt-2 font-display text-[1.5rem] leading-none font-[680] tracking-[-0.03em]">{formatMoney({ minor, currency })}</dd>
    </div>
  )
}
