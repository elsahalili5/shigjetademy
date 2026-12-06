import { useRef, useState } from 'react'
import type { Expense } from '@shigjetademy/shared/financial-records'
import { useVoidExpense } from '../hooks/use-expense-actions'
import { toExpenseForm } from '../utils/expense-form'
import { ExpenseDialog } from './expense-dialog'

interface ExpenseActionsProps {
  organizationId: string
  expense: Expense
}

/** Edit and void for one expense on record; a second click confirms the void, which keeps the expense but takes it off the totals */
export function ExpenseActions({ organizationId, expense }: ExpenseActionsProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const voidExpense = useVoidExpense(organizationId)
  const [isConfirming, setIsConfirming] = useState(false)

  if (expense.is_voided) return null

  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" className="button button--ghost min-h-9 px-3 text-[0.93rem]" aria-label={`Edit ${expense.description}`} onClick={() => dialogRef.current?.showModal()}>
        Edit
      </button>
      <ExpenseDialog key={`${expense.id}-${expense.amount_minor}-${expense.description}-${expense.incurred_on}`} dialogRef={dialogRef} organizationId={organizationId} initialValues={toExpenseForm(expense)} expenseId={expense.id} />
      {isConfirming ? (
        <>
          <button type="button" className="button button--primary min-h-9 px-3 text-[0.93rem]" disabled={voidExpense.isPending} onClick={() => voidExpense.mutate(expense.id, { onSettled: () => setIsConfirming(false) })}>
            Confirm void
          </button>
          <button type="button" className="button button--ghost min-h-9 px-3 text-[0.93rem]" onClick={() => setIsConfirming(false)}>
            Keep
          </button>
        </>
      ) : (
        <button type="button" className="button button--ghost min-h-9 px-3 text-[0.93rem]" aria-label={`Void ${expense.description}`} onClick={() => setIsConfirming(true)}>
          Void
        </button>
      )}
    </span>
  )
}
