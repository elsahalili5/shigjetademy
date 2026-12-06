// What was collected, given back and kept, read from the ledger. The institution sees its own; the platform sees everyone's and the split per institution. Nothing here
// writes: the numbers are the ledger rows added up, so they always agree with what the webhooks and refunds recorded.
import type { Prisma } from '@generated/prisma/client.ts'
import { isPaymentCurrency } from '@shigjetademy/shared/money'
import type { PaymentTotals, PaymentTransaction, PaymentsSummary, PlatformPaymentsSummary } from '@shigjetademy/shared/payments'
import { prisma } from '@lib/prisma.ts'

type Scope = {
  /** Left out for the whole platform */
  organizationId?: string
}

const toCurrency = (value: string) => {
  if (!isPaymentCurrency(value)) throw new Error(`Unsupported currency ${value}`)
  return value
}

type LedgerSum = {
  currency: string
  kind: 'PAYMENT' | 'REFUND'
  gross: number
  fee: number
  net: number
}

/** Payments add up as positives and refunds as negatives, so collected less refunded is the net kept; the fee and payable are the plain sums */
const toTotals = (sums: LedgerSum[]): PaymentTotals[] => {
  const byCurrency = new Map<string, PaymentTotals>()
  for (const sum of sums) {
    const totals = byCurrency.get(sum.currency) ?? { currency: toCurrency(sum.currency), collected_minor: 0, refunded_minor: 0, fee_minor: 0, payable_minor: 0 }
    if (sum.kind === 'PAYMENT') totals.collected_minor += sum.gross
    else totals.refunded_minor += -sum.gross
    totals.fee_minor += sum.fee
    totals.payable_minor += sum.net
    byCurrency.set(sum.currency, totals)
  }
  return [...byCurrency.values()].sort((a, b) => a.currency.localeCompare(b.currency))
}

const sumLedger = async (where: Prisma.LedgerEntryWhereInput) => {
  const rows = await prisma.ledgerEntry.groupBy({ by: ['organization_id', 'currency', 'kind'], where, _sum: { gross_minor: true, fee_minor: true, net_minor: true } })
  return rows.map((row) => ({ organizationId: row.organization_id, currency: row.currency, kind: row.kind, gross: row._sum.gross_minor ?? 0, fee: row._sum.fee_minor ?? 0, net: row._sum.net_minor ?? 0 }))
}

export const getOrganizationSummary = async ({ organizationId }: { organizationId: string }): Promise<PaymentsSummary> => ({ totals: toTotals(await sumLedger({ organization_id: organizationId })) })

export const getPlatformSummary = async (): Promise<PlatformPaymentsSummary> => {
  const rows = await sumLedger({})
  const organizations = await prisma.organization.findMany({ where: { id: { in: [...new Set(rows.map((row) => row.organizationId))] } }, select: { id: true, name: true }, orderBy: { name: 'asc' } })
  return {
    totals: toTotals(rows),
    organizations: organizations.map((organization) => ({ organization, totals: toTotals(rows.filter((row) => row.organizationId === organization.id)) })),
  }
}

type ListTransactionsParams = Scope & {
  limit: number
  /** Only entries older than this, to read the next page */
  before?: Date
}

/** Newest first; a refund's amounts are negative */
export const listTransactions = async ({ organizationId, limit, before }: ListTransactionsParams): Promise<PaymentTransaction[]> => {
  const entries = await prisma.ledgerEntry.findMany({
    where: { organization_id: organizationId, created_at: before ? { lt: before } : undefined },
    orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
    take: limit,
    select: {
      id: true,
      kind: true,
      gross_minor: true,
      fee_minor: true,
      net_minor: true,
      fee_rate_bps: true,
      currency: true,
      created_at: true,
      organization: { select: { id: true, name: true } },
      invoice: { select: { description: true, student: { select: { id: true, first_name: true, last_name: true } } } },
      payment: { select: { payer: { select: { first_name: true, last_name: true } } } },
    },
  })
  return entries.map((entry) => ({
    id: entry.id,
    kind: entry.kind,
    gross_minor: entry.gross_minor,
    fee_minor: entry.fee_minor,
    net_minor: entry.net_minor,
    fee_rate_bps: entry.fee_rate_bps,
    currency: toCurrency(entry.currency),
    created_at: entry.created_at.toISOString(),
    description: entry.invoice.description,
    organization: entry.organization,
    student: entry.invoice.student,
    payer: entry.payment.payer,
  }))
}
