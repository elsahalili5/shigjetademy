import type { PaymentTransaction } from '@shigjetademy/shared/payments'
import { formatMoney } from '#/lib/payment-terms'
import { useFormatDateTime } from '#/lib/use-format-date'
import { useMessages } from '#/lib/i18n'
import { transactionsTableMessages } from './transactions-table.messages'

const HEADER_CELL_CLASS = 'px-5 py-3 text-left text-[0.87rem] font-[650] text-ink-3'

const NUMBER_HEADER_CLASS = 'px-5 py-3 text-right text-[0.87rem] font-[650] text-ink-3'

const CELL_CLASS = 'px-5 py-3.5 align-middle'

const NUMBER_CELL_CLASS = 'tabular px-5 py-3.5 text-right align-middle'

interface TransactionsTableProps {
  transactions: PaymentTransaction[]
  /** The platform's view names the institution on each row */
  hasOrganization: boolean
}

/** Every payment and refund with the fee split worked out when it happened; a refund's amounts are negative */
export function TransactionsTable({ transactions, hasOrganization }: TransactionsTableProps) {
  const m = useMessages(transactionsTableMessages)
  const formatDateTime = useFormatDateTime()
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse" aria-label={m.transactions}>
        <thead className="border-b border-rule">
          <tr>
            <th scope="col" className={HEADER_CELL_CLASS}>
              {m.when}
            </th>
            {hasOrganization ? (
              <th scope="col" className={HEADER_CELL_CLASS}>
                {m.institution}
              </th>
            ) : null}
            <th scope="col" className={HEADER_CELL_CLASS}>
              {m.student}
            </th>
            <th scope="col" className={HEADER_CELL_CLASS}>
              {m.for}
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
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr key={transaction.id} className="border-b border-rule last:border-b-0">
              <td className={`${CELL_CLASS} whitespace-nowrap`}>
                <time dateTime={transaction.created_at}>{formatDateTime(transaction.created_at)}</time>
              </td>
              {hasOrganization ? <td className={CELL_CLASS}>{transaction.organization.name}</td> : null}
              <td className={CELL_CLASS}>
                {transaction.student.first_name} {transaction.student.last_name}
                {transaction.payer ? <span className="block text-[0.88rem] text-ink-3">{m.paidBy(`${transaction.payer.first_name} ${transaction.payer.last_name}`)}</span> : null}
              </td>
              <td className={CELL_CLASS}>
                {transaction.description}
                {transaction.kind === 'REFUND' ? <span className="ml-2 rounded-full bg-kraft-wash px-2 py-0.5 text-[0.85rem] font-semibold text-kraft-ink">{m.refund}</span> : null}
              </td>
              <td className={NUMBER_CELL_CLASS}>{formatMoney({ minor: transaction.gross_minor, currency: transaction.currency })}</td>
              <td className={NUMBER_CELL_CLASS}>{formatMoney({ minor: transaction.fee_minor, currency: transaction.currency })}</td>
              <td className={NUMBER_CELL_CLASS}>{formatMoney({ minor: transaction.net_minor, currency: transaction.currency })}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
