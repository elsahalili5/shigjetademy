import { Timer } from 'lucide-react'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { useTitle } from '#/lib/use-title'
import { useFocusSession } from '../hooks/use-focus-session'
import { formatCountdown, getCurrentGoal, getFocusTimerStatus } from '../utils/focus-session'
import { FocusGoalCard } from './focus-goal-card'
import { FocusTimerCard } from './focus-timer-card'
import { FocusTipsCard } from './focus-tips-card'
import { useMessages } from '#/lib/i18n'
import { focusPageMessages } from './focus-page.messages'

/** A student's focus timer: goals for the sitting, a length to pick, and a countdown that keeps running while they use the rest of the app */
export function FocusPage() {
  const m = useMessages(focusPageMessages)
  const focus = useFocusSession()
  const status = getFocusTimerStatus({ session: focus.session, isFinished: focus.isFinished })
  const countdown = formatCountdown(focus.remainingMs)
  useTitle(status === 'running' ? `${countdown} · Focus` : 'Focus · Shigjetademy')

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={Timer} title={m.focus} subtitle={m.setAGoalStart} />
      <div className="grid gap-5 px-[clamp(20px,3.4vw,44px)] pb-10 min-[1080px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <FocusTimerCard
          status={status}
          minutes={focus.session.minutes}
          remainingMs={focus.remainingMs}
          goal={getCurrentGoal(focus.session.goals)?.text ?? ''}
          onMinutesChange={focus.setMinutes}
          onStart={focus.start}
          onPause={focus.pause}
          onReset={focus.reset}
        />
        {/* Wide: the column is exactly as tall as the timer, the goals scroll inside it and the tips keep their place */}
        <div className="relative min-[1080px]:min-h-[34rem]">
          <div className="grid gap-5 min-[1080px]:absolute min-[1080px]:inset-0 min-[1080px]:grid-rows-[minmax(0,1fr)_auto]">
            <FocusGoalCard goals={focus.session.goals} onAdd={focus.addGoal} onToggle={focus.toggleGoal} onRemove={focus.removeGoal} />
            <FocusTipsCard />
          </div>
        </div>
      </div>
    </div>
  )
}
