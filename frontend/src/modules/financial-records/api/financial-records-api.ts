import { apiClient } from '#/api/client'
import { downloadFile } from '#/api/files'
import type { Expense, ExpenseInput, FinancialRecords, RecordsRange } from '@shigjetademy/shared/financial-records'

type RecordsParams = RecordsRange & {
  organizationId: string
}

type ExpenseParams = {
  organizationId: string
  expenseId: string
}

const base = (organizationId: string) => `/organizations/${organizationId}/financial-records`

export const financialRecordsApi = {
  get: ({ organizationId, from, to }: RecordsParams) => apiClient.get<FinancialRecords>(base(organizationId), { params: { from, to } }),
  exportCsv: ({ organizationId, from, to }: RecordsParams) => downloadFile(`${base(organizationId)}/export?from=${from}&to=${to}`),
  addExpense: ({ organizationId, input }: { organizationId: string; input: ExpenseInput }) => apiClient.post<Expense>(`${base(organizationId)}/expenses`, input),
  updateExpense: ({ organizationId, expenseId, input }: ExpenseParams & { input: ExpenseInput }) => apiClient.put<Expense>(`${base(organizationId)}/expenses/${expenseId}`, input),
  voidExpense: ({ organizationId, expenseId }: ExpenseParams) => apiClient.post<Expense>(`${base(organizationId)}/expenses/${expenseId}/void`),
}
