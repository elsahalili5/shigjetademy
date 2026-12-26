import { useEffect, useId, useState } from 'react'
import type { ChangeEvent } from 'react'
import { CalendarX, Presentation } from 'lucide-react'
import type { LessonPlanSession } from '@shigjetademy/shared/lesson-plans'
import { todayIn } from '@shigjetademy/shared/calendar-day'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SectionCard } from '#/components/SectionCard'
import { SelectField } from '#/components/SelectField'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useFormatLessonSlot } from '#/lib/use-format-date'
import { AuthField } from '#/modules/auth/components/auth-field'
import { useLessonPlanSessions } from '../hooks/use-lesson-plan-sessions'
import { getLessonPlanSessionKey, getLessonPlanSessionLabel } from '../utils/session-label'
import { LessonPlanEditor } from './lesson-plan-editor'
import { useMessages } from '#/lib/i18n'
import { lessonsPageMessages } from './lessons-page.messages'

interface LessonsPageProps {
  organizationId: string
  /** The organization's time zone, for what counts as today */
  timeZone: string
}

/** Pick a day, then one of its lesson sessions, then plan it: its topic ahead of time, and what was covered once it starts */
export function LessonsPage({ organizationId, timeZone }: LessonsPageProps) {
  const m = useMessages(lessonsPageMessages)
  const dateId = useId()
  const [date, setDate] = useState(() => todayIn(timeZone))
  const [session, setSession] = useState<LessonPlanSession | null>(null)

  // Another day has other sessions, so the choice starts over
  const handleDateChange = (event: ChangeEvent<HTMLInputElement>) => {
    setDate(event.target.value)
    setSession(null)
  }

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={Presentation} title={m.lessons} subtitle={m.planASessionS} />

      <div className="grid min-w-0 gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        <SectionCard title={m.session}>
          <div className="grid gap-4 px-5 py-4">
            <div className="max-w-xs">
              <AuthField id={dateId} label={m.date} type="date" value={date} onChange={handleDateChange} />
            </div>
            <LessonPlanSessionPicker organizationId={organizationId} date={date} session={session} onChange={setSession} />
          </div>
        </SectionCard>
        {date && session ? <LessonPlanEditor params={{ organizationId, groupId: session.group_id, date, startTime: session.start_time }} groupName={session.name} course={session.course} /> : null}
      </div>
    </div>
  )
}

interface LessonPlanSessionPickerProps {
  organizationId: string
  date: string
  session: LessonPlanSession | null
  onChange: (session: LessonPlanSession | null) => void
}

/** The day's sessions to choose from, one per group and start time, or why there are none */
function LessonPlanSessionPicker({ organizationId, date, session, onChange }: LessonPlanSessionPickerProps) {
  const m = useMessages(lessonsPageMessages)
  const pickerId = useId()
  const sessions = useLessonPlanSessions({ organizationId, date })
  const formatLessonSlot = useFormatLessonSlot()

  // The day's only session needs no manual pick; a day with none or several still does
  useEffect(() => {
    if (session === null && sessions.data?.length === 1) onChange(sessions.data[0])
  }, [sessions.data, session, onChange])

  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => onChange(sessions.data?.find((item) => getLessonPlanSessionKey(item) === event.target.value) ?? null)

  if (!date) return null
  if (sessions.status === 'error') return <LoadError what="sessions" onRetry={() => void sessions.refetch()} />
  if (!sessions.data) return <SkeletonRows />
  if (sessions.data.length === 0) return <EmptyMessage icon={CalendarX} title={m.noLessonsOnThis} text={m.pickAnotherDateTo} />

  return (
    <SelectField id={pickerId} label={m.group} value={session ? getLessonPlanSessionKey(session) : ''} onChange={handleChange}>
      <option value="">{m.chooseAGroup}</option>
      {sessions.data.map((item) => (
        <option key={getLessonPlanSessionKey(item)} value={getLessonPlanSessionKey(item)}>
          {getLessonPlanSessionLabel(item)}
          {item.rescheduled_from ? m.rescheduledFrom(formatLessonSlot({ day: item.rescheduled_from.date, time: item.rescheduled_from.start_time })) : null}
        </option>
      ))}
    </SelectField>
  )
}
