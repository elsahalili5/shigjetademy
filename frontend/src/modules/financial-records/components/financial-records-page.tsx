import { useRef, useState } from 'react'
import { Download, FileSpreadsheet, Plus } from 'lucide-react'
import type { RecordsRange } from '@shigjetademy/shared/financial-records'
import { PAYMENT_CURRENCIES } from '@shigjetademy/shared/money'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { showErrorToast } from '#/lib/error-toast'
import { saveFile } from '#/lib/save-file'
import { useOrganizationProfile } from '#/modules/organization/hooks/use-organization-profile'
import { useExportRecords } from '../hooks/use-export-records'
import { useFinancialRecords } from '../hooks/use-financial-records'
import { RANGE_PRESETS, RANGE_PRESET_LABELS, getPresetRange } from '../utils/date-range'
import { getEmptyExpense, toExpenseFromEntry } from '../utils/expense-form'
import { ExpenseActions } from './expense-actions'
import { ExpenseDialog } from './expense-dialog'
import { RecordsTable } from './records-table'
import { RecordsTotals } from './records-totals'

interface FinancialRecordsPageProps {
  organizationId: string
  organizationName: string
}

const toToday = () => new Date().toISOString().slice(0, 10)

/** The school's money in one place: what was collected, refunded and spent between two days, with a CSV for the accountant and a way to record expenses */
export function FinancialRecordsPage({ organizationId, organizationName }: FinancialRecordsPageProps) {
  // Fixed when the page opens, so the default range doesn't move under the user
  const [today] = useState(toToday)
  const [range, setRange] = useState<RecordsRange>(() => getPresetRange({ preset: 'this-year', today }))
  const records = useFinancialRecords({ organizationId, ...range })
  const profile = useOrganizationProfile(organizationId)
  const exportRecords = useExportRecords(organizationId)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const defaultCurrency = PAYMENT_CURRENCIES.find((currency) => currency === profile.data?.currency) ?? 'EUR'

  const handleAdd = () => dialogRef.current?.showModal()

  const handleExport = () => {
    exportRecords.mutate(range, {
      onSuccess: (blob) => saveFile({ blob, fileName: `financial-records-${range.from}-to-${range.to}.csv` }),
      onError: (error) => showErrorToast(error),
    })
  }

  const isRangeValid = range.from !== '' && range.to !== '' && range.from <= range.to

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={FileSpreadsheet} title="Financial records" subtitle={organizationName}>
        <button type="button" className="button button--primary" onClick={handleAdd}>
          <Plus size={17} strokeWidth={2} aria-hidden="true" />
          Add expense
        </button>
      </DashboardPageHeader>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        <RangeControls range={range} today={today} onChange={setRange} onExport={handleExport} isExporting={exportRecords.isPending} canExport={isRangeValid} />
        {isRangeValid ? <RecordsBody organizationId={organizationId} query={records} /> : <p className="rounded-card border border-rule px-5 py-4 text-ink-2">Choose a start date that is not after the end date.</p>}
      </div>
      <ExpenseDialog key={defaultCurrency} dialogRef={dialogRef} organizationId={organizationId} initialValues={getEmptyExpense({ today, currency: defaultCurrency })} />
    </div>
  )
}

interface RangeControlsProps {
  range: RecordsRange
  today: string
  onChange: (range: RecordsRange) => void
  onExport: () => void
  isExporting: boolean
  canExport: boolean
}

function RangeControls({ range, today, onChange, onExport, isExporting, canExport }: RangeControlsProps) {
  return (
    <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
      <label className="grid gap-1 text-[0.93rem] font-semibold">
        From
        <input type="date" className="min-h-10 rounded-xl border border-rule-strong px-3 font-normal" value={range.from} onChange={(event) => onChange({ ...range, from: event.target.value })} />
      </label>
      <label className="grid gap-1 text-[0.93rem] font-semibold">
        To
        <input type="date" className="min-h-10 rounded-xl border border-rule-strong px-3 font-normal" value={range.to} onChange={(event) => onChange({ ...range, to: event.target.value })} />
      </label>
      <div role="group" aria-label="Quick ranges" className="flex flex-wrap gap-2">
        {RANGE_PRESETS.map((preset) => (
          <button key={preset} type="button" className="min-h-10 rounded-full border border-rule px-3.5 text-[0.93rem] font-semibold text-ink-2 hover:border-ink-3 hover:text-ink" onClick={() => onChange(getPresetRange({ preset, today }))}>
            {RANGE_PRESET_LABELS[preset]}
          </button>
        ))}
      </div>
      <button type="button" className="button button--ghost ml-auto min-h-10 px-4" disabled={isExporting || !canExport} onClick={onExport}>
        <Download size={16} strokeWidth={1.9} aria-hidden="true" />
        {isExporting ? 'Exporting…' : 'Export CSV'}
      </button>
    </div>
  )
}

interface RecordsBodyProps {
  organizationId: string
  query: ReturnType<typeof useFinancialRecords>
}

function RecordsBody({ organizationId, query }: RecordsBodyProps) {
  if (query.status === 'error') return <LoadError what="financial records" onRetry={() => void query.refetch()} />
  if (!query.data) return <SkeletonRows />
  return (
    <>
      <RecordsTotals totals={query.data.totals} />
      {query.data.entries.length === 0 ? (
        <div className="rounded-card border border-rule">
          <EmptyMessage icon={FileSpreadsheet} title="No records in these dates." text="Payments, refunds and expenses show here." />
        </div>
      ) : (
        <div className="rounded-card border border-rule">
          <RecordsTable
            entries={query.data.entries}
            renderActions={(entry) => {
              const expense = toExpenseFromEntry(entry)
              return expense ? <ExpenseActions organizationId={organizationId} expense={expense} /> : null
            }}
          />
        </div>
      )}
    </>
  )
}
