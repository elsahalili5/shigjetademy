import { CalendarClock, Hourglass, ListChecks, Trophy } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Test } from '@shigjetademy/shared/tests'
import { useClock } from '../hooks/use-clock'
import { useFormatWindow } from '../hooks/use-format-window'
import { getOnlineTestStatus } from '../utils/online-test-status'
import { getQuestionCountLabel, getTimeLimitLabel } from '../utils/points'
import { TestBadge } from './test-badge'
import { useMessages } from '#/lib/i18n'
import { onlineTestWindowMessages } from './online-test-window.messages'

/** The status changes when the test opens or closes, so it ticks */
const STATUS_TICK_MS = 5000

interface OnlineTestWindowProps {
  test: Test
}

/** One line for lists: the test's status, when it is open, its time limit, and its questions and points */
export function OnlineTestWindow({ test }: OnlineTestWindowProps) {
  const formatWindow = useFormatWindow()
  const status = getOnlineTestStatus({ test, now: new Date(useClock(STATUS_TICK_MS)) })
  return (
    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.93rem] text-ink-2">
      <TestBadge tone={status.tone}>{status.label}</TestBadge>
      <span>{formatWindow({ opensAt: test.held_at, closesAt: test.closes_at })}</span>
      <span aria-hidden="true">·</span>
      <span>{getTimeLimitLabel(test.time_limit_minutes)}</span>
      <span aria-hidden="true">·</span>
      <span>
        {getQuestionCountLabel(test.question_count)}, {test.max_points} {test.max_points === 1 ? 'point' : 'points'}
      </span>
    </p>
  )
}

/** The test's facts as a panel, for its own page */
export function OnlineTestFacts({ test }: OnlineTestWindowProps) {
  const m = useMessages(onlineTestWindowMessages)
  const formatWindow = useFormatWindow()
  const status = getOnlineTestStatus({ test, now: new Date(useClock(STATUS_TICK_MS)) })
  return (
    <div className="grid gap-4 rounded-card border border-rule px-5 py-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <TestBadge tone={status.tone}>{status.label}</TestBadge>
        <span className="text-[0.93rem] text-ink-3">{m.onlineTest}</span>
      </div>
      <dl className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <Fact icon={CalendarClock} label={m.open} value={formatWindow({ opensAt: test.held_at, closesAt: test.closes_at })} />
        <Fact icon={Hourglass} label={m.timeLimit} value={getTimeLimitLabel(test.time_limit_minutes)} />
        <Fact icon={ListChecks} label={m.questions} value={String(test.question_count)} />
        <Fact icon={Trophy} label={m.points} value={String(test.max_points)} />
      </dl>
    </div>
  )
}

interface FactProps {
  icon: LucideIcon
  label: string
  value: string
}

function Fact({ icon: Icon, label, value }: FactProps) {
  return (
    <div className="grid min-w-0 gap-0.5">
      <dt className="flex items-center gap-1.5 text-[0.85rem] text-ink-3">
        <Icon size={14} strokeWidth={1.9} aria-hidden="true" />
        {label}
      </dt>
      <dd className="font-semibold break-words">{value}</dd>
    </div>
  )
}
