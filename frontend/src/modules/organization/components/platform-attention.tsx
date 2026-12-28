import type { ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, MailWarning, RotateCcw, UserX } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import type { CommissionAmount, FailedMoneyMovement, PlatformStats } from '@shigjetademy/shared/organization'
import { formatDate } from '#/lib/format'
import { useMessages } from '#/lib/i18n'
import { formatMoney } from '#/lib/payment-terms'
import { platformAttentionMessages } from './platform-attention.messages'

interface PlatformCommissionProps {
  commission: PlatformStats['commission']
}

/** Shigjetademy's earnings at a glance: this month and all time, one line per currency, with the way to the full breakdown */
export function PlatformCommission({ commission }: PlatformCommissionProps) {
  const m = useMessages(platformAttentionMessages)
  const isEmpty = commission.total.length === 0
  return (
    <section className="rounded-card border border-rule bg-green-wash/40 p-5" aria-labelledby="commission-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="commission-title" className="text-[1.15rem] font-[650]">
            {m.commission}
          </h2>
          <p className="mt-1 text-[0.93rem] text-ink-3">{m.commissionHint}</p>
        </div>
        <Link to="/dashboard/$module" params={{ module: 'payments' }} className="button button--ghost min-h-10 bg-white px-4 text-[0.95rem]">
          {m.openPayments}
        </Link>
      </div>
      {isEmpty ? (
        <p className="mt-4 text-ink-2">{m.noCommission}</p>
      ) : (
        <dl className="mt-4 grid grid-cols-2 gap-3 max-[520px]:grid-cols-1">
          <CommissionFigure label={m.thisMonth} amounts={commission.this_month} currencies={commission.total.map((row) => row.currency)} />
          <CommissionFigure label={m.allTime} amounts={commission.total} currencies={commission.total.map((row) => row.currency)} />
        </dl>
      )}
    </section>
  )
}

interface CommissionFigureProps {
  label: string
  amounts: CommissionAmount[]
  /** Every currency ever earned in, so a quiet month still shows zero rather than nothing */
  currencies: string[]
}

function CommissionFigure({ label, amounts, currencies }: CommissionFigureProps) {
  return (
    <div className="rounded-xl bg-white p-4">
      <dt className="text-[0.93rem] font-semibold text-ink-2">{label}</dt>
      {currencies.map((currency) => (
        <dd key={currency} className="tabular mt-1.5 font-display text-[2rem] leading-none font-[680] tracking-[-0.03em]">
          {formatMoney({ minor: amounts.find((row) => row.currency === currency)?.fee_minor ?? 0, currency })}
        </dd>
      ))}
    </div>
  )
}

interface NeedsAttentionProps {
  attention: PlatformStats['needs_attention']
}

/** What the platform admin may want to act on; only the kinds that have something in them are listed */
export function NeedsAttention({ attention }: NeedsAttentionProps) {
  const m = useMessages(platformAttentionMessages)
  const { unfinished_setup: unfinished, unconfirmed_accounts: unconfirmed, failed_payments: payments, failed_refunds: refunds } = attention
  const isClear = unfinished.count + unconfirmed + payments.count + refunds.count === 0

  return (
    <section className="rounded-card border border-rule p-5" aria-labelledby="attention-title">
      <h2 id="attention-title" className="text-[1.15rem] font-[650]">
        {m.needsAttention}
      </h2>
      {isClear ? (
        <p className="mt-3 flex items-center gap-2 text-ink-2">
          <CheckCircle2 size={18} strokeWidth={2} className="text-green-deep" aria-hidden="true" />
          {m.allClear}
        </p>
      ) : (
        <ul className="mt-3 grid">
          {unfinished.count > 0 ? (
            <AttentionItem icon={UserX} title={m.unfinishedSetup(unfinished.count)}>
              <ul className="mt-1.5 grid gap-1 text-[0.93rem] text-ink-2">
                {unfinished.people.map((person) => (
                  <li key={person.id}>
                    <span className="font-semibold text-ink">{person.name}</span> · <a className="text-ink-2" href={`mailto:${person.email}`}>{person.email}</a> · {m.signedUpOn(formatDate(person.signed_up_at))}
                  </li>
                ))}
                {unfinished.count > unfinished.people.length ? <li className="text-ink-3">{m.andMore(unfinished.count - unfinished.people.length)}</li> : null}
              </ul>
            </AttentionItem>
          ) : null}
          {unconfirmed > 0 ? (
            <AttentionItem icon={MailWarning} title={m.unconfirmed(unconfirmed)}>
              <p className="mt-1 text-[0.93rem] text-ink-3">{m.unconfirmedHint}</p>
            </AttentionItem>
          ) : null}
          {payments.count > 0 ? (
            <AttentionItem icon={AlertTriangle} tone="warn" title={m.failedPayments(payments.count)}>
              <FailedList items={payments.items} total={payments.count} />
            </AttentionItem>
          ) : null}
          {refunds.count > 0 ? (
            <AttentionItem icon={RotateCcw} tone="warn" title={m.failedRefunds(refunds.count)}>
              <FailedList items={refunds.items} total={refunds.count} />
            </AttentionItem>
          ) : null}
        </ul>
      )}
    </section>
  )
}

interface AttentionItemProps {
  icon: LucideIcon
  title: string
  tone?: 'info' | 'warn'
  children: ReactNode
}

function AttentionItem({ icon: Icon, title, tone = 'info', children }: AttentionItemProps) {
  return (
    <li className="flex gap-3 border-t border-rule py-3.5 first:border-t-0 first:pt-1">
      <span className={`grid size-9 flex-none place-items-center rounded-[10px] ${tone === 'warn' ? 'bg-coral-wash text-coral-deep' : 'bg-kraft-wash text-kraft-ink'}`} aria-hidden="true">
        <Icon size={17} strokeWidth={2} />
      </span>
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        {children}
      </div>
    </li>
  )
}

interface FailedListProps {
  items: FailedMoneyMovement[]
  total: number
}

function FailedList({ items, total }: FailedListProps) {
  const m = useMessages(platformAttentionMessages)
  return (
    <ul className="mt-1.5 grid gap-1 text-[0.93rem] text-ink-2">
      {items.map((item) => (
        <li key={item.id}>
          <span className="font-semibold text-ink">{item.organization_name}</span> · {formatMoney({ minor: item.amount_minor, currency: item.currency })} · {formatDate(item.at)} · <span className="text-ink-3">{item.reason ?? m.noReason}</span>
        </li>
      ))}
      {total > items.length ? <li className="text-ink-3">{m.andMore(total - items.length)}</li> : null}
    </ul>
  )
}
