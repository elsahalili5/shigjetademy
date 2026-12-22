import { useId } from 'react'
import { Download, FileText } from 'lucide-react'
import type { ReportTerm } from '@shigjetademy/shared/grades'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import type { DashboardPageHeaderBackTo } from '#/components/DashboardPageHeader'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import type { ReportCardSource } from '../api/performance-api'
import { useReportCard } from '../hooks/use-report-card'
import { isNotFoundError } from '../utils/not-found'
import { getTermLabel } from '../utils/term-label'
import { ReportCard } from './report-card'

interface ReportCardPageProps {
  organizationId: string
  source: ReportCardSource
  /** The term in the address; null for the one that holds today */
  termId: string | null
  onPickTerm: (termId: string) => void
  backTo?: DashboardPageHeaderBackTo
}

/** A student's report card on screen, with a term to pick and a button that saves it as a PDF through the browser's print dialog */
export function ReportCardPage({ organizationId, source, termId, onPickTerm, backTo }: ReportCardPageProps) {
  const card = useReportCard({ organizationId, source, termId })
  const subtitle = card.data ? `${card.data.student.first_name} ${card.data.student.last_name}` : 'Term report'

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto print:h-auto print:overflow-visible">
      <div className="print:hidden">
        <DashboardPageHeader icon={FileText} title="Report card" subtitle={subtitle} backTo={backTo}>
          {card.data ? (
            <>
              <TermPicker terms={card.data.terms} termId={card.data.term?.id ?? null} onPick={onPickTerm} />
              <button type="button" className="button button--primary min-h-11 px-4 text-base" onClick={() => window.print()}>
                <Download size={17} strokeWidth={2} aria-hidden="true" />
                Download PDF
              </button>
            </>
          ) : null}
        </DashboardPageHeader>
        {card.data ? <p className="px-[clamp(20px,3.4vw,44px)] pb-4 text-[0.93rem] text-ink-2">In the print window, choose “Save as PDF” as the destination.</p> : null}
      </div>
      <div className="px-[clamp(20px,3.4vw,44px)] pb-10 print:p-0">
        <ReportCardContent card={card} />
      </div>
    </div>
  )
}

interface ReportCardContentProps {
  card: ReturnType<typeof useReportCard>
}

function ReportCardContent({ card }: ReportCardContentProps) {
  if (card.status === 'error' && isNotFoundError(card.error)) return <EmptyMessage icon={FileText} title="Student not found." text="They aren’t in any of the groups you can report on." />
  if (card.status === 'error') return <LoadError what="report card" onRetry={() => void card.refetch()} />
  if (!card.data) return <SkeletonRows />
  return <ReportCard card={card.data} />
}

interface TermPickerProps {
  terms: ReportTerm[]
  termId: string | null
  onPick: (termId: string) => void
}

function TermPicker({ terms, termId, onPick }: TermPickerProps) {
  const id = useId()
  if (terms.length === 0) return null
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-[0.95rem] font-semibold">
      Term
      <select id={id} className="min-h-11 rounded-[10px] border border-rule-strong bg-white px-3 font-normal" value={termId ?? ''} onChange={(event) => onPick(event.target.value)}>
        {terms.map((term) => (
          <option key={term.id} value={term.id}>
            {getTermLabel(term)}
          </option>
        ))}
      </select>
    </label>
  )
}
