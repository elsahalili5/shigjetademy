import { Receipt } from 'lucide-react'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useTransactions } from '../hooks/use-transactions'
import { TransactionsTable } from './transactions-table'
import { useMessages } from '#/lib/i18n'
import { transactionsSectionMessages } from './transactions-section.messages'

interface TransactionsSectionProps {
  /** Null for the platform's books, across every institution */
  organizationId: string | null
}

/** The money movements, newest first, with a button for the next page */
export function TransactionsSection({ organizationId }: TransactionsSectionProps) {
  const m = useMessages(transactionsSectionMessages)
  const transactions = useTransactions(organizationId)

  if (transactions.status === 'error') return <LoadError what="transactions" onRetry={() => void transactions.refetch()} />
  if (!transactions.data) return <SkeletonRows />
  const rows = transactions.data.pages.flat()
  if (rows.length === 0) return <EmptyMessage icon={Receipt} title={m.noTransactionsYet} text={m.paymentsAndRefundsShow} />
  return (
    <div className="grid gap-3">
      <div className="rounded-card border border-rule">
        <TransactionsTable transactions={rows} hasOrganization={organizationId === null} />
      </div>
      {transactions.hasNextPage ? (
        <button type="button" className="button button--ghost mx-auto min-h-11 px-5" disabled={transactions.isFetchingNextPage} onClick={() => void transactions.fetchNextPage()}>
          {transactions.isFetchingNextPage ? m.loading : m.loadMore}
        </button>
      ) : null}
    </div>
  )
}
