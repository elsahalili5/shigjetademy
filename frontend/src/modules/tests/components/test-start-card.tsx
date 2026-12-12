import type { Test } from '@shigjetademy/shared/tests'
import { FormAlert } from '#/components/FormAlert'
import { getErrorMessage } from '#/lib/error-message'
import { useFormatDateTime } from '#/lib/use-format-date'
import type { useAttemptActions } from '../hooks/use-attempt-actions'
import { useClock } from '../hooks/use-clock'
import { getTimeLimitLabel } from '../utils/points'
import { getOnlineTestPhase } from '../utils/online-test-phase'
import { OnlineTestWindow } from './online-test-window'

const PHASE_TICK_MS = 1000

interface TestStartCardProps {
  test: Test
  start: ReturnType<typeof useAttemptActions>['start']
}

/** Before the student starts: when the test is open, its time limit, and Start while it is open */
export function TestStartCard({ test, start }: TestStartCardProps) {
  const formatDateTime = useFormatDateTime()
  // Ticks, so Start shows the moment the test opens
  const now = useClock(PHASE_TICK_MS)
  const phase = getOnlineTestPhase({ test, now: new Date(now) })

  return (
    <div className="grid gap-4 rounded-card border border-rule px-5 py-5">
      <OnlineTestWindow test={test} />
      {test.description ? <p className="whitespace-pre-wrap break-words">{test.description}</p> : null}
      <StartCardAction phase={phase} test={test} start={start} opensLabel={formatDateTime(test.held_at)} />
      {start.error ? <FormAlert>{getErrorMessage(start.error)}</FormAlert> : null}
    </div>
  )
}

interface StartCardActionProps extends TestStartCardProps {
  phase: ReturnType<typeof getOnlineTestPhase>
  opensLabel: string
}

function StartCardAction({ phase, test, start, opensLabel }: StartCardActionProps) {
  if (phase === 'NOT_OPEN') return <p className="text-ink-2">This test opens {opensLabel}.</p>
  if (phase === 'CLOSED') return <p className="text-ink-2">This test has closed.</p>
  if (test.question_count === 0) return <p className="text-ink-2">This test has no questions yet.</p>
  return (
    <div className="grid gap-3">
      <p className="text-ink-2">
        {test.time_limit_minutes === null ? 'You have until the test closes.' : `Once you start, you have ${getTimeLimitLabel(test.time_limit_minutes)}, or until the test closes if that comes first. The clock keeps running if you leave the page.`} You get one try.
      </p>
      <button type="button" className="button button--primary min-h-10 w-fit px-4 text-base" disabled={start.isPending} onClick={() => start.mutate()}>
        {start.isPending ? 'Starting…' : 'Start test'}
      </button>
    </div>
  )
}
