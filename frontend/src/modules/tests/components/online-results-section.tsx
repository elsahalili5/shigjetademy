import { useState } from 'react'
import { Users } from 'lucide-react'
import type { TestSheet, TestSheetRow } from '@shigjetademy/shared/tests'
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
import { AttemptReviewPanel } from './attempt-review-panel'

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
  const [reviewedId, setReviewedId] = useState<string | null>(null)
  const [isConfirmingRelease, setIsConfirmingRelease] = useState(false)
  // Ticks, so Release shows once the test closes
  const now = useClock(PHASE_TICK_MS)
  const phase = getOnlineTestPhase({ test: sheet, now: new Date(now) })
  const unmarked = sheet.rows.reduce((sum, row) => sum + (row.attempt?.unmarked_count ?? 0), 0)
  const canRelease = sheet.can_edit && !sheet.released_at && phase === 'CLOSED'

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
                  <th scope="col" className={HEADER_CELL_CLASS}>
                    Points / {sheet.max_points}
                  </th>
                  <th scope="col" className={HEADER_CELL_CLASS}>
                    <span className="sr-only">Answers</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sheet.rows.map((row) => (
                  <AttemptRow key={row.student.id} row={row} phase={phase} isReviewed={row.student.id === reviewedId} onReview={() => setReviewedId(row.student.id)} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
      {reviewedId ? (
        <AttemptReviewPanel key={reviewedId} organizationId={organizationId} testId={sheet.id} studentId={reviewedId} canMark={sheet.can_edit} onClose={() => setReviewedId(null)} />
      ) : null}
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
  isReviewed: boolean
  onReview: () => void
}

function AttemptRow({ row, phase, isReviewed, onReview }: AttemptRowProps) {
  const name = fullName(row.student)
  return (
    <tr className={`border-b border-rule last:border-b-0 ${isReviewed ? 'bg-mist' : ''}`}>
      <th scope="row" className={`${CELL_CLASS} text-left font-semibold`}>
        {name}
      </th>
      <td className={CELL_CLASS}>{getAttemptStatusLabel({ row, phase })}</td>
      <td className={`${CELL_CLASS} font-data`}>{getPointsCell(row)}</td>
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

const getAttemptStatusLabel = ({ row, phase }: { row: TestSheetRow; phase: OnlineTestPhase }) => {
  if (row.result?.is_absent) return 'Absent'
  if (!row.attempt) return phase === 'CLOSED' ? 'Didn’t start' : 'Not started'
  if (row.attempt.status === 'IN_PROGRESS') return 'Taking it now'
  if (row.attempt.unmarked_count > 0) return `Submitted · ${row.attempt.unmarked_count} to mark`
  return 'Submitted'
}

const getPointsCell = (row: TestSheetRow) => {
  if (row.result && row.result.points !== null) return String(row.result.points)
  if (row.attempt) return String(row.attempt.awarded_points)
  return '–'
}
