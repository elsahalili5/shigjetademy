import { useRef, useState } from 'react'
import { Users } from 'lucide-react'
import type { TestSheet, TestSheetRow, TestStudent } from '@shigjetademy/shared/tests'
import { ConfirmGroup } from '#/components/ConfirmGroup'
import { EmptyMessage } from '#/components/EmptyMessage'
import { FormAlert } from '#/components/FormAlert'
import { SectionCard } from '#/components/SectionCard'
import { getErrorMessage } from '#/lib/error-message'
import { fullName } from '#/lib/full-name'
import { useClock } from '../hooks/use-clock'
import { useReleaseResults } from '../hooks/use-release-results'
import { getOnlineTestPhase } from '../utils/online-test-phase'
import type { OnlineTestPhase } from '../utils/online-test-phase'
import { AttemptReviewDialog } from './attempt-review-dialog'
import { TestBadge } from './test-badge'
import type { TestBadgeTone } from './test-badge'

const HEADER_CELL_CLASS = 'px-4 py-3 text-left text-[0.87rem] font-[650] text-ink-3'

const CELL_CLASS = 'px-4 py-3'

const PHASE_TICK_MS = 5000

interface OnlineResultsSectionProps {
  organizationId: string
  sheet: TestSheet
}

/** Every student of the group with where they are on the online test, their answers to review and mark, and releasing everyone's results once it closes */
export function OnlineResultsSection({ organizationId, sheet }: OnlineResultsSectionProps) {
  const release = useReleaseResults({ organizationId, testId: sheet.id })
  const [reviewed, setReviewed] = useState<TestStudent | null>(null)
  const reviewDialogRef = useRef<HTMLDialogElement>(null)
  const [isConfirmingRelease, setIsConfirmingRelease] = useState(false)
  // Ticks, so Release shows once the test closes
  const now = useClock(PHASE_TICK_MS)
  const phase = getOnlineTestPhase({ test: sheet, now: new Date(now) })
  const unmarked = sheet.rows.reduce((sum, row) => sum + (row.attempt?.unmarked_count ?? 0), 0)
  const canRelease = sheet.can_edit && !sheet.released_at && phase === 'CLOSED'

  const handleReview = (student: TestStudent) => {
    setReviewed(student)
    reviewDialogRef.current?.showModal()
  }

  const handleCloseReview = () => {
    reviewDialogRef.current?.close()
    setReviewed(null)
  }

  const handleRelease = () => release.mutate(undefined, { onSettled: () => setIsConfirmingRelease(false) })

  return (
    <>
      <SectionCard
        title="Students"
        action={
          canRelease && !isConfirmingRelease ? (
            <button type="button" className="button button--primary min-h-10 px-4 text-base" disabled={release.isPending} onClick={() => setIsConfirmingRelease(true)}>
              Release results
            </button>
          ) : null
        }
      >
        <AttemptCounts rows={sheet.rows} />
        <ReleaseNote sheet={sheet} phase={phase} unmarked={unmarked} />
        {isConfirmingRelease ? (
          <div className="border-b border-rule px-5 py-3">
            <ConfirmGroup label="Release results" question="Send every student their result? Those who didn’t start count as absent." confirmLabel="Release" onConfirm={handleRelease} onCancel={() => setIsConfirmingRelease(false)} />
          </div>
        ) : null}
        {release.error ? (
          <div className="px-5 py-3">
            <FormAlert>{getErrorMessage(release.error)}</FormAlert>
          </div>
        ) : null}
        {sheet.rows.length === 0 ? (
          <EmptyMessage icon={Users} title="No students in this group." text="Students enrolled in the group show here with their attempts." />
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse" aria-label={`Attempts at ${sheet.title}`}>
              <thead className="border-b border-rule">
                <tr>
                  <th scope="col" className={HEADER_CELL_CLASS}>
                    Student
                  </th>
                  <th scope="col" className={HEADER_CELL_CLASS}>
                    Status
                  </th>
                  <th scope="col" className={`${HEADER_CELL_CLASS} text-right`}>
                    Points
                  </th>
                  <th scope="col" className={HEADER_CELL_CLASS}>
                    <span className="sr-only">Answers</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sheet.rows.map((row) => (
                  <AttemptRow key={row.student.id} row={row} phase={phase} maxPoints={sheet.max_points} onReview={() => handleReview(row.student)} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
      <AttemptReviewDialog dialogRef={reviewDialogRef} organizationId={organizationId} testId={sheet.id} student={reviewed} canMark={sheet.can_edit} onClose={handleCloseReview} />
    </>
  )
}

interface ReleaseNoteProps {
  sheet: TestSheet
  phase: OnlineTestPhase
  unmarked: number
}

/** What stands between the test and its release, or that it is released */
function ReleaseNote({ sheet, phase, unmarked }: ReleaseNoteProps) {
  const text = getReleaseNote({ isReleased: !!sheet.released_at, phase, unmarked })
  return <p className="border-b border-rule px-5 py-3 text-[0.93rem] text-ink-2">{text}</p>
}

const getReleaseNote = ({ isReleased, phase, unmarked }: { isReleased: boolean; phase: OnlineTestPhase; unmarked: number }) => {
  if (isReleased) return 'Results released. Students and the gradebook have them; a later mark changes the result.'
  if (phase !== 'CLOSED') return 'Release the results once the test closes.'
  if (unmarked > 0) return `${unmarked} written ${unmarked === 1 ? 'answer' : 'answers'} to mark before releasing.`
  return 'Everything is marked. Release the results when you’re ready.'
}

interface AttemptRowProps {
  row: TestSheetRow
  phase: OnlineTestPhase
  maxPoints: number
  onReview: () => void
}

function AttemptRow({ row, phase, maxPoints, onReview }: AttemptRowProps) {
  const name = fullName(row.student)
  return (
    <tr className="border-b border-rule last:border-b-0">
      <th scope="row" className={`${CELL_CLASS} text-left font-semibold`}>
        {name}
      </th>
      <td className={CELL_CLASS}>
        <AttemptStatusBadge row={row} phase={phase} />
      </td>
      <td className={`${CELL_CLASS} text-right font-semibold whitespace-nowrap tabular-nums`}>{getPointsCell({ row, maxPoints })}</td>
      <td className={`${CELL_CLASS} text-right`}>
        {row.attempt ? (
          <button type="button" className="button button--ghost min-h-9 px-3.5 text-[0.95rem]" aria-label={`Answers of ${name}`} onClick={onReview}>
            {row.attempt.unmarked_count > 0 ? 'Mark' : 'Answers'}
          </button>
        ) : null}
      </td>
    </tr>
  )
}

type AttemptStatus = {
  label: string
  tone: TestBadgeTone
}

const getAttemptStatus = ({ row, phase }: { row: TestSheetRow; phase: OnlineTestPhase }): AttemptStatus => {
  if (row.result?.is_absent) return { label: 'Absent', tone: 'kraft' }
  if (!row.attempt) return phase === 'CLOSED' ? { label: 'Didn’t start', tone: 'kraft' } : { label: 'Not started', tone: 'muted' }
  if (row.attempt.status === 'IN_PROGRESS') return { label: 'Taking it now', tone: 'amber' }
  if (row.attempt.unmarked_count > 0) return { label: `${row.attempt.unmarked_count} to mark`, tone: 'coral' }
  return { label: 'Submitted', tone: 'green' }
}

interface AttemptStatusBadgeProps {
  row: TestSheetRow
  phase: OnlineTestPhase
}

function AttemptStatusBadge({ row, phase }: AttemptStatusBadgeProps) {
  const status = getAttemptStatus({ row, phase })
  return <TestBadge tone={status.tone}>{status.label}</TestBadge>
}

/** Released points, or the attempt's points so far, out of the test's */
const getPointsCell = ({ row, maxPoints }: { row: TestSheetRow; maxPoints: number }) => {
  if (row.result && row.result.points !== null) return `${row.result.points} / ${maxPoints}`
  if (row.attempt) return `${row.attempt.awarded_points} / ${maxPoints}`
  return '–'
}

interface AttemptCountsProps {
  rows: TestSheetRow[]
}

/** How many have submitted, are taking it now and haven't started */
function AttemptCounts({ rows }: AttemptCountsProps) {
  const submitted = rows.filter((row) => row.attempt?.status === 'SUBMITTED').length
  const taking = rows.filter((row) => row.attempt?.status === 'IN_PROGRESS').length
  const counts = [
    { label: 'Submitted', value: submitted },
    { label: 'Taking it now', value: taking },
    { label: 'Not started', value: rows.length - submitted - taking },
  ]
  return (
    <dl className="grid grid-cols-3 border-b border-rule">
      {counts.map((count) => (
        <div key={count.label} className="grid gap-0.5 border-r border-rule px-5 py-3 last:border-r-0">
          <dt className="text-[0.85rem] text-ink-3">{count.label}</dt>
          <dd className="text-[1.25rem] font-semibold tabular-nums">{count.value}</dd>
        </div>
      ))}
    </dl>
  )
}
