// A school's money in one place: payments and refunds read from the ledger, the school's own expenses beside them, added up per currency. Nothing is ever deleted: a wrong
// expense is voided and stays on record, counted nowhere.
import type { Prisma } from '@generated/prisma/client.ts'
import { isPaymentCurrency } from '@shigjetademy/shared/money'
import { MAX_RECORD_ENTRIES } from '@shigjetademy/shared/financial-records'
import type { Expense, ExpenseInput, FinancialRecords, RecordEntry, RecordTotals, RecordsRange } from '@shigjetademy/shared/financial-records'
import { addDays, toDate, toDay } from '@lib/calendar-day.ts'
import { HttpError } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'

const toCurrency = (value: string) => {
  if (!isPaymentCurrency(value)) throw new Error(`Unsupported currency ${value}`)
  return value
}

const expenseSelect = { id: true, incurred_on: true, category: true, description: true, supplier: true, amount_minor: true, currency: true, voided_at: true } as const satisfies Prisma.ExpenseSelect

type StoredExpense = Prisma.ExpenseGetPayload<{ select: typeof expenseSelect }>

const toExpense = (expense: StoredExpense): Expense => ({
  id: expense.id,
  incurred_on: toDay(expense.incurred_on),
  category: expense.category,
  description: expense.description,
  supplier: expense.supplier,
  amount_minor: expense.amount_minor,
  currency: toCurrency(expense.currency),
  is_voided: expense.voided_at !== null,
})

type GetRecordsParams = RecordsRange & {
  organizationId: string
}

const emptyTotals = (currency: RecordTotals['currency']): RecordTotals => ({ currency, collected_minor: 0, refunded_minor: 0, fee_minor: 0, expenses_minor: 0, result_minor: 0 })

/** The organization's payments, refunds and expenses between two days, newest first, with each currency's totals. Totals cover the whole range; the list stops at the most recent lines. */
export const getFinancialRecords = async ({ organizationId, from, to }: GetRecordsParams): Promise<FinancialRecords> => {
  if (from > to) throw new HttpError(400, 'The start date is after the end date.')
  const ledgerWhere: Prisma.LedgerEntryWhereInput = { organization_id: organizationId, created_at: { gte: toDate(from), lt: toDate(addDays({ day: to, days: 1 })) } }
  const expenseWhere: Prisma.ExpenseWhereInput = { organization_id: organizationId, incurred_on: { gte: toDate(from), lte: toDate(to) } }

  const [ledger, expenses] = await Promise.all([
    prisma.ledgerEntry.findMany({
      where: ledgerWhere,
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      select: { id: true, kind: true, gross_minor: true, fee_minor: true, net_minor: true, currency: true, created_at: true, invoice: { select: { description: true, student: { select: { first_name: true, last_name: true } } } } },
    }),
    prisma.expense.findMany({ where: expenseWhere, orderBy: [{ incurred_on: 'desc' }, { created_at: 'desc' }], select: expenseSelect }),
  ])

  const totals = new Map<string, RecordTotals>()
  const totalsFor = (currency: string) => {
    const row = totals.get(currency) ?? emptyTotals(toCurrency(currency))
    totals.set(currency, row)
    return row
  }
  for (const entry of ledger) {
    const row = totalsFor(entry.currency)
    if (entry.kind === 'PAYMENT') row.collected_minor += entry.gross_minor
    else row.refunded_minor += -entry.gross_minor
    row.fee_minor += entry.fee_minor
    row.result_minor += entry.net_minor
  }
  for (const expense of expenses) {
    if (expense.voided_at) continue
    const row = totalsFor(expense.currency)
    row.expenses_minor += expense.amount_minor
    row.result_minor -= expense.amount_minor
  }

  const entries: RecordEntry[] = [
    ...ledger.map((entry): RecordEntry => ({
      id: entry.id,
      kind: entry.kind,
      date: toDay(entry.created_at),
      description: entry.invoice.description,
      party: `${entry.invoice.student.first_name} ${entry.invoice.student.last_name}`,
      category: null,
      currency: toCurrency(entry.currency),
      gross_minor: entry.gross_minor,
      fee_minor: entry.fee_minor,
      net_minor: entry.net_minor,
      is_voided: false,
    })),
    ...expenses.map((expense): RecordEntry => ({
      id: expense.id,
      kind: 'EXPENSE',
      date: toDay(expense.incurred_on),
      description: expense.description,
      party: expense.supplier || null,
      category: expense.category,
      currency: toCurrency(expense.currency),
      gross_minor: -expense.amount_minor,
      fee_minor: 0,
      net_minor: -expense.amount_minor,
      is_voided: expense.voided_at !== null,
    })),
  ]
    .sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1))
    .slice(0, MAX_RECORD_ENTRIES)

  return { totals: [...totals.values()].sort((a, b) => a.currency.localeCompare(b.currency)), entries }
}

type ExpenseParams = {
  organizationId: string
  expenseId: string
}

const toData = (input: ExpenseInput) => ({
  incurred_on: toDate(input.incurred_on),
  category: input.category,
  description: input.description,
  supplier: input.supplier ?? '',
  amount_minor: input.amount_minor,
  currency: input.currency,
})

export const addExpense = async ({ organizationId, userId, input }: { organizationId: string; userId: string; input: ExpenseInput }) =>
  toExpense(await prisma.expense.create({ data: { organization_id: organizationId, created_by_user_id: userId, ...toData(input) }, select: expenseSelect }))

/** Edits an expense that is still on record; a voided one is closed to changes */
export const updateExpense = async ({ organizationId, expenseId, input }: ExpenseParams & { input: ExpenseInput }) => {
  const { count } = await prisma.expense.updateMany({ where: { id: expenseId, organization_id: organizationId, voided_at: null }, data: toData(input) })
  if (count === 0) await refuseMissingOrVoided({ organizationId, expenseId })
  return toExpense(await prisma.expense.findUniqueOrThrow({ where: { id: expenseId }, select: expenseSelect }))
}

/** Takes an expense off the totals; it stays on record, marked void */
export const voidExpense = async ({ organizationId, expenseId }: ExpenseParams) => {
  const { count } = await prisma.expense.updateMany({ where: { id: expenseId, organization_id: organizationId, voided_at: null }, data: { voided_at: new Date() } })
  if (count === 0) await refuseMissingOrVoided({ organizationId, expenseId })
  return toExpense(await prisma.expense.findUniqueOrThrow({ where: { id: expenseId }, select: expenseSelect }))
}

const refuseMissingOrVoided = async ({ organizationId, expenseId }: ExpenseParams) => {
  const expense = await prisma.expense.findFirst({ where: { id: expenseId, organization_id: organizationId }, select: { id: true } })
  if (!expense) throw new HttpError(404, 'Expense not found')
  throw new HttpError(409, 'This expense is already void.')
}
