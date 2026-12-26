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
import { useMessages, localized } from '#/lib/i18n'
import { onlineResultsSectionMessages } from './online-results-section.messages'

const HEADER_CELL_CLASS = 'px-4 py-3 text-left text-[0.87rem] font-[650] text-ink-3'

const CELL_CLASS = 'px-4 py-3'

const PHASE_TICK_MS = 5000

interface OnlineResultsSectionProps {
  organizationId: string
  sheet: TestSheet
}

/** Every student of the group with where they are on the online test, their answers to review and mark, and releasing everyone's results once it closes */
export function OnlineResultsSection({ organizationId, sheet }: OnlineResultsSectionProps) {
  const m = useMessages(onlineResultsSectionMessages)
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
        title={m.students}
        action={
          canRelease && !isConfirmingRelease ? (
            <button type="button" className="button button--primary min-h-10 px-4 text-base" disabled={release.isPending} onClick={() => setIsConfirmingRelease(true)}>
              {m.releaseResults}
            </button>
          ) : null
        }
      >
        <AttemptCounts rows={sheet.rows} />
        <ReleaseNote sheet={sheet} phase={phase} unmarked={unmarked} />
        {isConfirmingRelease ? (
          <div className="border-b border-rule px-5 py-3">
            <ConfirmGroup label={m.releaseResults} question={m.sendEveryStudentTheir} confirmLabel={m.release} onConfirm={handleRelease} onCancel={() => setIsConfirmingRelease(false)} />
          </div>
        ) : null}
        {release.error ? (
          <div className="px-5 py-3">
            <FormAlert>{getErrorMessage(release.error)}</FormAlert>
          </div>
        ) : null}
        {sheet.rows.length === 0 ? (
          <EmptyMessage icon={Users} title={m.noStudentsInThis} text={m.studentsEnrolledInThe} />
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse" aria-label={m.attemptsAt({ title: sheet.title })}>
              <thead className="border-b border-rule">
                <tr>
                  <th scope="col" className={HEADER_CELL_CLASS}>
                    {m.student}
                  </th>
                  <th scope="col" className={HEADER_CELL_CLASS}>
                    {m.status}
                  </th>
                  <th scope="col" className={`${HEADER_CELL_CLASS} text-right`}>
                    {m.points}
                  </th>
                  <th scope="col" className={HEADER_CELL_CLASS}>
                    <span className="sr-only">{m.answers}</span>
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

const RESULTS_COPY = localized({
  en: {
    released: 'Results released. Students and the gradebook have them; a later mark changes the result.',
    releaseWhenClosed: 'Release the results once the test closes.',
    toMark: (count: number) => `${count} written ${count === 1 ? 'answer' : 'answers'} to mark before releasing.`,
    allMarked: 'Everything is marked. Release the results when you’re ready.',
    absent: 'Absent',
    didntStart: 'Didn’t start',
    notStarted: 'Not started',
    taking: 'Taking it now',
    submitted: 'Submitted',
    countToMark: (count: number) => `${count} to mark`,
  },
  sq: {
    released: 'Rezultatet u publikuan. Nxënësit dhe regjistri i notave i kanë; një vlerësim i mëvonshëm e ndryshon rezultatin.',
    releaseWhenClosed: 'Publikojini rezultatet sapo testi të mbyllet.',
    toMark: (count: number) => `${count} ${count === 1 ? 'përgjigje me shkrim' : 'përgjigje me shkrim'} për t’u vlerësuar para publikimit.`,
    allMarked: 'Gjithçka është vlerësuar. Publikojini rezultatet kur të jeni gati.',
    absent: 'Mungoi',
    didntStart: 'Nuk e nisi',
    notStarted: 'Pa nisur',
    taking: 'Duke e bërë tani',
    submitted: 'Dorëzuar',
    countToMark: (count: number) => `${count} për t’u vlerësuar`,
  },
})

const getReleaseNote = ({ isReleased, phase, unmarked }: { isReleased: boolean; phase: OnlineTestPhase; unmarked: number }) => {
  if (isReleased) return RESULTS_COPY.released
  if (phase !== 'CLOSED') return RESULTS_COPY.releaseWhenClosed
  if (unmarked > 0) return RESULTS_COPY.toMark(unmarked)
  return RESULTS_COPY.allMarked
}

interface AttemptRowProps {
  row: TestSheetRow
  phase: OnlineTestPhase
  maxPoints: number
  onReview: () => void
}

function AttemptRow({ row, phase, maxPoints, onReview }: AttemptRowProps) {
  const m = useMessages(onlineResultsSectionMessages)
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
          <button type="button" className="button button--ghost min-h-9 px-3.5 text-[0.95rem]" aria-label={m.answersOf({ name })} onClick={onReview}>
            {row.attempt.unmarked_count > 0 ? m.mark : m.answers}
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
  if (row.result?.is_absent) return { label: RESULTS_COPY.absent, tone: 'kraft' }
  if (!row.attempt) return phase === 'CLOSED' ? { label: RESULTS_COPY.didntStart, tone: 'kraft' } : { label: RESULTS_COPY.notStarted, tone: 'muted' }
  if (row.attempt.status === 'IN_PROGRESS') return { label: RESULTS_COPY.taking, tone: 'amber' }
  if (row.attempt.unmarked_count > 0) return { label: RESULTS_COPY.countToMark(row.attempt.unmarked_count), tone: 'coral' }
  return { label: RESULTS_COPY.submitted, tone: 'green' }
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
  const m = useMessages(onlineResultsSectionMessages)
  const submitted = rows.filter((row) => row.attempt?.status === 'SUBMITTED').length
  const taking = rows.filter((row) => row.attempt?.status === 'IN_PROGRESS').length
  const counts = [
    { label: m.submitted, value: submitted },
    { label: m.takingItNow, value: taking },
    { label: m.notStarted, value: rows.length - submitted - taking },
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
