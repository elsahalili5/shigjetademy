import { Info } from 'lucide-react'
import type { Test } from '@shigjetademy/shared/tests'
import { FormAlert } from '#/components/FormAlert'
import { getErrorMessage } from '#/lib/error-message'
import { useFormatDateTime } from '#/lib/use-format-date'
import type { useAttemptActions } from '../hooks/use-attempt-actions'
import { useClock } from '../hooks/use-clock'
import { getOnlineTestPhase } from '../utils/online-test-phase'
import { getTimeLimitLabel } from '../utils/points'
import { OnlineTestFacts } from './online-test-window'

const PHASE_TICK_MS = 1000

interface TestStartCardProps {
  test: Test
  start: ReturnType<typeof useAttemptActions>['start']
}

/** Before the student starts: the test's facts, how the attempt works, and Start while it is open */
export function TestStartCard({ test, start }: TestStartCardProps) {
  const formatDateTime = useFormatDateTime()
  // Ticks, so Start shows the moment the test opens
  const now = useClock(PHASE_TICK_MS)
  const phase = getOnlineTestPhase({ test, now: new Date(now) })

  return (
    <div className="grid gap-4">
      <OnlineTestFacts test={test} />
      <div className="grid gap-4 rounded-card border border-rule px-5 py-5">
        {test.description ? <p className="whitespace-pre-wrap break-words">{test.description}</p> : null}
        <StartCardAction phase={phase} test={test} start={start} opensLabel={formatDateTime(test.held_at)} />
        {start.error ? <FormAlert>{getErrorMessage(start.error)}</FormAlert> : null}
      </div>
    </div>
  )
}

interface StartCardActionProps extends TestStartCardProps {
  phase: ReturnType<typeof getOnlineTestPhase>
  opensLabel: string
}

function StartCardAction({ phase, test, start, opensLabel }: StartCardActionProps) {
  if (phase === 'NOT_OPEN') return <p className="text-ink-2">This test opens {opensLabel}. Start shows here then.</p>
  if (phase === 'CLOSED') return <p className="text-ink-2">This test has closed.</p>
  if (test.question_count === 0) return <p className="text-ink-2">This test has no questions yet.</p>
  return (
    <div className="grid gap-4">
      <ul className="grid gap-2 text-ink-2">
        <StartRule text={test.time_limit_minutes === null ? 'You have until the test closes.' : `You have ${getTimeLimitLabel(test.time_limit_minutes)} once you start, or until the test closes if that comes first.`} />
        <StartRule text="The clock keeps running if you leave the page. Your answers save as you go." />
        <StartRule text="You get one try. Once you submit, your answers can’t change." />
      </ul>
      <button type="button" className="button button--primary min-h-11 w-fit px-5 text-base" disabled={start.isPending} onClick={() => start.mutate()}>
        {start.isPending ? 'Starting…' : 'Start test'}
      </button>
    </div>
  )
}

interface StartRuleProps {
  text: string
}

function StartRule({ text }: StartRuleProps) {
  return (
    <li className="flex gap-2.5">
      <Info size={17} strokeWidth={1.9} className="mt-0.5 flex-none text-green-deep" aria-hidden="true" />
      <span>{text}</span>
    </li>
  )
}
