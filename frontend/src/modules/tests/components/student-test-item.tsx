import type { ReactNode } from 'react'
import { FileQuestion } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import type { StudentTest, TestResult } from '@shigjetademy/shared/tests'
import { useLearningChild } from '#/lib/learning-child'
import { useFormatDateTime } from '#/lib/use-format-date'
import { useClock } from '../hooks/use-clock'
import { getOnlineTestPhase } from '../utils/online-test-phase'
import { getPointsLabel, getResultPointsLabel } from '../utils/points'
import { OnlineTestWindow } from './online-test-window'
import { TestBadge } from './test-badge'
import { useMessages } from '#/lib/i18n'
import { studentTestItemMessages } from './student-test-item.messages'

const PHASE_TICK_MS = 5000

interface StudentTestItemProps {
  test: StudentTest
  /** Held already, so a missing result is worth saying */
  isPast: boolean
}

/** One test for its student: when it is held or open, its points, an online test's state, and their own result once it is recorded or released */
export function StudentTestItem({ test, isPast }: StudentTestItemProps) {
  const m = useMessages(studentTestItemMessages)
  const formatDateTime = useFormatDateTime()
  // A guardian reads a child's list and takes nothing
  const isChildView = !!useLearningChild()
  const isOnline = test.format === 'ONLINE'
  const canOpen = isOnline && !isChildView

  return (
    <li className="flex gap-4 border-b border-rule px-5 py-4 last:border-b-0">
      <span className="grid size-10 flex-none place-items-center rounded-xl bg-green-wash text-green-deep" aria-hidden="true">
        <FileQuestion size={19} strokeWidth={1.8} />
      </span>
      <div className="grid min-w-0 flex-1 gap-1">
        <h3 className="font-semibold break-words">
          {canOpen ? (
            <Link to="/dashboard/tests/$testId" params={{ testId: test.id }} className="text-ink underline-offset-2 hover:underline">
              {test.title}
            </Link>
          ) : (
            test.title
          )}
        </h3>
        <p className="text-[0.93rem] text-ink-2">
          {test.group.name} · {test.group.course_name}
        </p>
        {isOnline ? (
          <OnlineTestWindow test={test} />
        ) : (
          <p className="flex flex-wrap gap-x-3 text-[0.93rem] text-ink-2">
            <time dateTime={test.held_at}>{formatDateTime(test.held_at)}</time>
            <span>{getPointsLabel(test.max_points)}</span>
          </p>
        )}
        {test.description ? <p className="whitespace-pre-wrap break-words">{test.description}</p> : null}
        {test.result ? <StudentTestResult result={test.result} maxPoints={test.max_points} /> : null}
        {!test.result && isOnline ? <OnlineTestState test={test} canOpen={canOpen} /> : null}
        {!test.result && !isOnline && isPast ? <p className="text-[0.93rem] text-ink-3">{m.noResultYet}</p> : null}
      </div>
    </li>
  )
}

interface OnlineTestStateProps {
  test: StudentTest
  canOpen: boolean
}

/** Where the student is with an online test before its result: start, continue, submitted or missed */
function OnlineTestState({ test, canOpen }: OnlineTestStateProps) {
  const m = useMessages(studentTestItemMessages)
  // Ticks, so Start shows once the test opens and Missed once it closes
  const now = new Date(useClock(PHASE_TICK_MS))
  if (test.attempt?.status === 'SUBMITTED') return <StateLine badge={<TestBadge tone="green">{m.submitted}</TestBadge>} text={m.yourResultShowsOnce} />
  if (test.attempt?.status === 'IN_PROGRESS') return <OnlineTestLink testId={test.id} label={m.continueTest} canOpen={canOpen} fallback={m.inProgress} />
  const phase = getOnlineTestPhase({ test, now })
  if (phase === 'CLOSED') return <StateLine badge={<TestBadge tone="kraft">{m.missed}</TestBadge>} text={m.theTestClosedBefore} />
  if (phase === 'NOT_OPEN') return null
  return <OnlineTestLink testId={test.id} label={m.startTest} canOpen={canOpen} fallback={m.openNow} />
}

interface StateLineProps {
  badge: ReactNode
  text: string
}

function StateLine({ badge, text }: StateLineProps) {
  return (
    <p className="mt-1 flex flex-wrap items-center gap-2 text-[0.93rem] text-ink-2">
      {badge}
      {text}
    </p>
  )
}

interface OnlineTestLinkProps {
  testId: string
  label: string
  canOpen: boolean
  /** Said instead of the link where the reader can't take the test */
  fallback: string
}

function OnlineTestLink({ testId, label, canOpen, fallback }: OnlineTestLinkProps) {
  if (!canOpen) return <StateLine badge={<TestBadge tone="green">{fallback}</TestBadge>} text="" />
  return (
    <Link to="/dashboard/tests/$testId" params={{ testId }} className="button button--primary mt-1 min-h-9 w-fit px-3.5 text-[0.95rem]">
      {label}
    </Link>
  )
}

interface StudentTestResultProps {
  result: TestResult
  maxPoints: number
}

/** The student's own result: their points or that they were absent, and the note */
function StudentTestResult({ result, maxPoints }: StudentTestResultProps) {
  const m = useMessages(studentTestItemMessages)
  return (
    <div className="mt-1 grid gap-1 rounded-xl bg-mist px-3.5 py-3">
      {result.is_absent ? <p className="font-semibold text-kraft-ink">{m.absent}</p> : null}
      {result.points === null ? null : <p className="font-semibold">{getResultPointsLabel({ points: result.points, maxPoints })}</p>}
      {result.feedback ? <p className="whitespace-pre-wrap break-words">{result.feedback}</p> : null}
    </div>
  )
}
