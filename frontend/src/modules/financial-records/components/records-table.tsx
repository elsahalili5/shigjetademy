import type { ReactNode } from 'react'
import type { RecordEntry } from '@shigjetademy/shared/financial-records'
import { formatMoney } from '#/lib/payment-terms'
import { useFormatDay } from '#/lib/use-format-date'
import { EXPENSE_CATEGORY_LABELS } from '../utils/expense-form'
import { useMessages, localized } from '#/lib/i18n'
import { recordsTableMessages } from './records-table.messages'

const HEADER_CELL_CLASS = 'px-5 py-3 text-left text-[0.87rem] font-[650] text-ink-3'

const NUMBER_HEADER_CLASS = 'px-5 py-3 text-right text-[0.87rem] font-[650] text-ink-3'

const CELL_CLASS = 'px-5 py-3.5 align-middle'

const NUMBER_CELL_CLASS = 'tabular px-5 py-3.5 text-right align-middle'

const KIND_LABELS = localized({ en: { PAYMENT: 'Payment', REFUND: 'Refund', EXPENSE: 'Expense' }, sq: { PAYMENT: 'Pagesë', REFUND: 'Rimbursim', EXPENSE: 'Shpenzim' } })

interface RecordsTableProps {
  entries: RecordEntry[]
  /** What a row's expense can be done with: edit and void; payments and refunds have none */
  renderActions: (entry: RecordEntry) => ReactNode
}

/** Every payment, refund and expense in the dates, newest first; a voided expense stays, struck through */
export function RecordsTable({ entries, renderActions }: RecordsTableProps) {
  const m = useMessages(recordsTableMessages)
  const formatDay = useFormatDay()
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse" aria-label={m.records}>
        <thead className="border-b border-rule">
          <tr>
            <th scope="col" className={HEADER_CELL_CLASS}>
              {m.date}
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              {m.type}
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              {m.description}
            </th>
            <th scope="col" className={NUMBER_HEADER_CLASS}>
              {m.amount}
            </th>
            <th scope="col" className={NUMBER_HEADER_CLASS}>
              {m.fee}
            </th>
            <th scope="col" className={NUMBER_HEADER_CLASS}>
              {m.net}
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              <span className="sr-only">{m.actions}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id} className={`border-b border-rule last:border-b-0 ${entry.is_voided ? 'text-ink-3' : ''}`}>
              <td className={`${CELL_CLASS} whitespace-nowrap`}>
                <time dateTime={entry.date}>{formatDay(entry.date)}</time>
              </td>
              <td className={CELL_CLASS}>
                {KIND_LABELS[entry.kind]}
                {entry.is_voided ? <span className="ml-2 rounded-full bg-mist px-2 py-0.5 text-[0.85rem] font-semibold text-ink-2">{m.void}</span> : null}
              </td>
              <td className={CELL_CLASS}>
                <span className={entry.is_voided ? 'line-through' : ''}>{entry.description}</span>
                <span className="block text-[0.88rem] text-ink-3">{[entry.category ? EXPENSE_CATEGORY_LABELS[entry.category] : null, entry.party].filter(Boolean).join(' · ')}</span>
              </td>
              <td className={NUMBER_CELL_CLASS}>{formatMoney({ minor: entry.gross_minor, currency: entry.currency })}</td>
              <td className={NUMBER_CELL_CLASS}>{entry.fee_minor === 0 ? '' : formatMoney({ minor: entry.fee_minor, currency: entry.currency })}</td>
              <td className={NUMBER_CELL_CLASS}>{formatMoney({ minor: entry.net_minor, currency: entry.currency })}</td>
              <td className={`${CELL_CLASS} whitespace-nowrap text-right`}>{renderActions(entry)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
