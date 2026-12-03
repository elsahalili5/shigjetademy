import type { PaymentTotals } from '@shigjetademy/shared/payments'
import { formatMoney } from '#/lib/payment-terms'

interface PaymentTotalsProps {
  totals: PaymentTotals[]
  /** What the last tile calls the institution's share: "Owed to you" for an institution, "Owed to institutions" for the platform */
  payableLabel: string
}

/** The money at a glance, a row of tiles for each currency */
export function PaymentTotalsView({ totals, payableLabel }: PaymentTotalsProps) {
  if (totals.length === 0) return <p className="rounded-card border border-rule px-5 py-4 text-ink-2">No payments yet. Totals show here once someone pays.</p>
  return (
    <div className="grid gap-4">
      {totals.map((row) => (
        <section key={row.currency} aria-label={`Totals in ${row.currency}`}>
          {totals.length > 1 ? <h2 className="mb-2 font-data text-[0.84rem] tracking-[0.06em] text-ink-2 uppercase">{row.currency}</h2> : null}
          <dl className="grid grid-cols-4 gap-3 max-[900px]:grid-cols-2 max-[480px]:grid-cols-1">
            <MoneyTile label="Collected" minor={row.collected_minor} currency={row.currency} detail="Paid by students and parents" />
            <MoneyTile label="Refunded" minor={row.refunded_minor} currency={row.currency} detail="Given back" />
            <MoneyTile label="Platform fee" minor={row.fee_minor} currency={row.currency} detail="Kept by Shigjetademy, less refunded fees" />
            <MoneyTile label={payableLabel} minor={row.payable_minor} currency={row.currency} detail="Collected, less the fee and refunds" />
          </dl>
        </section>
      ))}
    </div>
  )
}

interface MoneyTileProps {
  label: string
  minor: number
  currency: string
  detail: string
}

function MoneyTile({ label, minor, currency, detail }: MoneyTileProps) {
  return (
    <div className="rounded-card border border-rule p-5">
      <dt className="text-[0.93rem] font-semibold text-ink-2">{label}</dt>
      <dd className="tabular mt-2 font-display text-[1.7rem] leading-none font-[680] tracking-[-0.03em]">{formatMoney({ minor, currency })}</dd>
      <dd className="mt-2 text-[0.88rem] text-ink-3">{detail}</dd>
    </div>
  )
}
