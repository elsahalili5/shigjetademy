import { useState } from 'react'
import { PiggyBank, WalletMinimal } from 'lucide-react'
import type { StudentWithCredit } from '@shigjetademy/shared/payments'
import { isApiError } from '#/api/client'
import { ConfirmGroup } from '#/components/ConfirmGroup'
import { EmptyMessage } from '#/components/EmptyMessage'
import { FormAlert } from '#/components/FormAlert'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { FormSuccess } from '#/modules/auth/components/form-success'
import { formatMoney } from '#/lib/payment-terms'
import { useRefundCredit, useStudentsWithCredit } from '../hooks/use-student-credit'
import { useMessages } from '#/lib/i18n'
import { creditStudentsMessages } from './credit-students.messages'

interface CreditStudentsProps {
  organizationId: string
}

/** Students with credit left from a move to another course, each with a way to refund it */
export function CreditStudents({ organizationId }: CreditStudentsProps) {
  const m = useMessages(creditStudentsMessages)
  const credits = useStudentsWithCredit(organizationId)
  const refundCredit = useRefundCredit(organizationId)
  // The row refunded last, kept for its currency: a fully refunded student leaves the list, so the outcome shows above it
  const [refunded, setRefunded] = useState<StudentWithCredit | null>(null)

  const handleRefund = (row: StudentWithCredit) => {
    setRefunded(row)
    refundCredit.mutate(row.student.id)
  }

  const outcome = refunded ? <RefundCreditOutcome mutation={refundCredit} currency={refunded.currency} /> : null

  if (credits.status === 'error') return <LoadError what={m.studentsWithCredit} onRetry={() => void credits.refetch()} />
  if (!credits.data) return <SkeletonRows />
  if (credits.data.length === 0) {
    return (
      <div className="grid gap-3">
        {outcome}
        <EmptyMessage icon={PiggyBank} title={m.noCredit} text={m.noCreditHint} />
      </div>
    )
  }
  return (
    <div className="grid gap-3">
      <p className="text-ink-2">{m.explained}</p>
      {outcome}
      <ul className="rounded-card border border-rule" aria-label={m.studentsWithCredit}>
        {credits.data.map((row) => (
          <CreditStudentRow key={`${row.student.id}/${row.currency}`} row={row} isPending={refundCredit.isPending} onRefund={handleRefund} />
        ))}
      </ul>
    </div>
  )
}

interface CreditStudentRowProps {
  row: StudentWithCredit
  isPending: boolean
  onRefund: (row: StudentWithCredit) => void
}

function CreditStudentRow({ row, isPending, onRefund }: CreditStudentRowProps) {
  const m = useMessages(creditStudentsMessages)
  const [isConfirming, setIsConfirming] = useState(false)
  const name = `${row.student.first_name} ${row.student.last_name}`
  const amount = formatMoney({ minor: row.amount_minor, currency: row.currency })

  const handleRefund = () => {
    setIsConfirming(false)
    onRefund(row)
  }

  return (
    <li className="border-b border-rule px-5 py-4 last:border-b-0">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-10 flex-none place-items-center rounded-xl bg-green-wash text-green-deep" aria-hidden="true">
          <WalletMinimal size={18} strokeWidth={1.9} />
        </span>
        <h3 className="min-w-0 flex-1 font-semibold break-words">
          {name} <span className="font-data text-[0.85rem] font-normal text-ink-2">{row.student.student_number}</span>
        </h3>
        <p className="tabular font-semibold">{amount}</p>
        {isConfirming ? (
          <ConfirmGroup label={m.refundCreditFor(name)} question={m.refundQuestion(amount)} confirmLabel={m.refund} onConfirm={handleRefund} onCancel={() => setIsConfirming(false)} />
        ) : (
          <button type="button" className="button button--ghost min-h-9 px-3.5 text-[0.95rem]" aria-label={m.refundCreditFor(name)} disabled={isPending} onClick={() => setIsConfirming(true)}>
            {m.refundCredit}
          </button>
        )}
      </div>
    </li>
  )
}

interface RefundCreditOutcomeProps {
  mutation: ReturnType<typeof useRefundCredit>
  currency: StudentWithCredit['currency']
}

/** What the last refund did: all of it, part of it with the rest kept as credit, or nothing */
function RefundCreditOutcome({ mutation, currency }: RefundCreditOutcomeProps) {
  const m = useMessages(creditStudentsMessages)
  if (mutation.isError) {
    const message = isApiError(mutation.error) ? (mutation.error.response?.data?.error ?? m.couldNotRefund) : m.couldNotRefund
    return <FormAlert>{message}</FormAlert>
  }
  if (!mutation.data) return null
  const refunded = formatMoney({ minor: mutation.data.refunded_minor, currency })
  if (mutation.data.failed_minor > 0) return <FormAlert>{m.partlyRefunded({ refunded, kept: formatMoney({ minor: mutation.data.failed_minor, currency }) })}</FormAlert>
  return <FormSuccess>{m.refunded(refunded)}</FormSuccess>
}
