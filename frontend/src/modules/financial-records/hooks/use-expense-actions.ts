import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ExpenseInput } from '@shigjetademy/shared/financial-records'
import { financialRecordsApi } from '../api/financial-records-api'
import { financialRecordQueryKeys } from '../utils/query-keys'

type SaveExpenseInput = {
  input: ExpenseInput
  /** Left out to add a new expense */
  expenseId?: string
}

/** Adds an expense, or saves changes to one; every range of records is read again, since the expense may fall in any */
export function useSaveExpense(organizationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ input, expenseId }: SaveExpenseInput) => (expenseId ? financialRecordsApi.updateExpense({ organizationId, expenseId, input }) : financialRecordsApi.addExpense({ organizationId, input })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: financialRecordQueryKeys.all(organizationId) }),
  })
}

/** Takes an expense off the totals; it stays on record, marked void */
export function useVoidExpense(organizationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (expenseId: string) => financialRecordsApi.voidExpense({ organizationId, expenseId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: financialRecordQueryKeys.all(organizationId) }),
  })
}
