import { fromMinorUnits } from '@shigjetademy/shared/money'
import type { RecordEntry } from '@shigjetademy/shared/financial-records'

const HEADER = ['Date', 'Type', 'Description', 'Student or supplier', 'Category', 'Currency', 'Amount', 'Platform fee', 'Net to school', 'Status']

/** Text that starts with one of these is read as a formula by a spreadsheet, so it is shown as text instead */
const FORMULA_START = /^[=+\-@\t\r]/

const toCell = (text: string) => {
  const safe = FORMULA_START.test(text) ? `'${text}` : text
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

/** A signed amount as a plain decimal like -12.50; a number is never read as a formula, so it needs no guarding */
const toAmount = (minor: number) => `${minor < 0 ? '-' : ''}${fromMinorUnits(Math.abs(minor))}`

const KIND_LABELS = { PAYMENT: 'Payment', REFUND: 'Refund', EXPENSE: 'Expense' } as const

/** The records as a CSV an accountant can open: one line per payment, refund or expense, oldest first */
export const toRecordsCsv = (entries: RecordEntry[]) => {
  const lines = [...entries].reverse().map((entry) =>
    [
      entry.date,
      KIND_LABELS[entry.kind],
      toCell(entry.description),
      toCell(entry.party ?? ''),
      entry.category ?? '',
      entry.currency,
      toAmount(entry.gross_minor),
      toAmount(entry.fee_minor),
      toAmount(entry.net_minor),
      entry.is_voided ? 'Void' : '',
    ].join(','),
  )
  return `${HEADER.join(',')}\n${lines.join('\n')}${lines.length > 0 ? '\n' : ''}`
}
