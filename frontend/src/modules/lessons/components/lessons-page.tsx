import { useId, useState } from 'react'
import type { ChangeEvent } from 'react'
import { CalendarX, Presentation } from 'lucide-react'
import type { LessonScheduleItem } from '@shigjetademy/shared/lesson-plans'
import { todayIn } from '@shigjetademy/shared/calendar-day'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useMessages } from '#/lib/i18n'
import { useFormatLessonDay, useFormatLessonSlot } from '#/lib/use-format-date'
import { useLessonSchedule } from '../hooks/use-lesson-schedule'
import { getLessonKey, getScheduleRange, groupLessonsByDay, LESSON_SCHEDULE_VIEWS } from '../utils/lesson-schedule'
import type { LessonScheduleView } from '../utils/lesson-schedule'
import { LessonPlanEditor } from './lesson-plan-editor'
import { lessonsPageMessages } from './lessons-page.messages'

interface LessonsPageProps {
  organizationId: string
  /** The organization's time zone, for what counts as today */
  timeZone: string
}

/** Every lesson the user plans, upcoming or earlier, grouped by day; the picked one opens beside the list (below it on narrow screens) */
export function LessonsPage({ organizationId, timeZone }: LessonsPageProps) {
  const m = useMessages(lessonsPageMessages)
  const [view, setView] = useState<LessonScheduleView>('UPCOMING')
  // A day picked on the calendar shows just that day's lessons, in place of the view
  const [day, setDay] = useState('')
  const [picked, setPicked] = useState<LessonScheduleItem | null>(null)
  const dayInputId = useId()
  const range = day ? { from: day, to: day } : getScheduleRange({ view, today: todayIn(timeZone) })
  const schedule = useLessonSchedule({ organizationId, ...range })
  // The owner and admins read the lecturers' plans; only a lecturer writes them
  const isReader = useActiveMembership()?.role !== 'LECTURER'

  const handleViewChange = (next: LessonScheduleView) => {
    setView(next)
    setDay('')
    setPicked(null)
  }

  const handleDayChange = (event: ChangeEvent<HTMLInputElement>) => {
    setDay(event.target.value)
    setPicked(null)
  }

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={Presentation} title={m.lessons} subtitle={isReader ? m.seeWhatEachGroup : m.planASessionS} />

      <div className="flex flex-wrap items-center gap-3 px-[clamp(20px,3.4vw,44px)] pb-5">
        <div className="inline-flex gap-1 rounded-full bg-haze p-1" role="group" aria-label={m.show}>
          {LESSON_SCHEDULE_VIEWS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={!day && view === option}
              onClick={() => handleViewChange(option)}
              className="min-h-10 rounded-full px-4 font-semibold text-ink-2 transition-colors hover:text-ink aria-pressed:bg-white aria-pressed:text-ink aria-pressed:shadow-[0_1px_2px_rgba(20,42,61,0.1),0_6px_14px_-8px_rgba(20,42,61,0.35)]"
            >
              {m.views[option]}
            </button>
          ))}
        </div>
        <label
          htmlFor={dayInputId}
          className={`inline-flex min-h-12 items-center gap-2 rounded-full border px-4 font-semibold transition-colors focus-within:border-ink ${day ? 'border-ink bg-white text-ink' : 'border-rule-strong text-ink-2 hover:text-ink'}`}
        >
          <span className="visually-hidden">{m.goToDay}</span>
          <input id={dayInputId} type="date" value={day} onChange={handleDayChange} className="tabular min-h-10 bg-transparent outline-none" />
        </label>
        {day ? null : <p className="text-[0.93rem] text-ink-3">{m.viewHints[view]}</p>}
      </div>

      <div className="grid flex-1 grid-cols-[minmax(280px,400px)_minmax(0,1fr)] items-start gap-5 px-[clamp(20px,3.4vw,44px)] pb-10 max-[1000px]:grid-cols-1">
        <section className="overflow-hidden rounded-card border border-rule" aria-label={m.lessonList}>
          <LessonList view={view} isDay={!!day} status={schedule.status} lessons={schedule.data} picked={picked} onPick={setPicked} onRetry={() => void schedule.refetch()} />
        </section>
        <section aria-label={m.planner} className="min-w-0">
          {picked ? (
            <LessonPlanEditor key={getLessonKey(picked)} params={{ organizationId, groupId: picked.group_id, date: picked.date, startTime: picked.start_time }} groupName={picked.name} course={picked.course} />
          ) : (
            <div className="rounded-card border border-dashed border-rule-strong px-5 py-10 max-[1000px]:hidden">
              <EmptyMessage icon={Presentation} title={m.pickLesson} text={isReader ? m.pickLessonToRead : m.pickLessonHint} />
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

interface LessonListProps {
  view: LessonScheduleView
  /** One day picked on the calendar, instead of the view's weeks */
  isDay: boolean
  status: 'pending' | 'error' | 'success'
  lessons?: LessonScheduleItem[]
  picked: LessonScheduleItem | null
  onPick: (lesson: LessonScheduleItem) => void
  onRetry: () => void
}

/** The view's lessons under their day, each with how far its plan has got */
function LessonList({ view, isDay, status, lessons, picked, onPick, onRetry }: LessonListProps) {
  const m = useMessages(lessonsPageMessages)
  const formatLessonSlot = useFormatLessonSlot()
  const formatLessonDay = useFormatLessonDay()

  if (status === 'error') return <LoadError what="lessons" onRetry={onRetry} />
  if (!lessons) return <SkeletonRows />
  if (lessons.length === 0) {
    if (isDay) return <EmptyMessage icon={CalendarX} title={m.noLessonsThatDay} text={m.noLessonsThatDayHint} />
    return view === 'UPCOMING' ? <EmptyMessage icon={CalendarX} title={m.noUpcoming} text={m.noUpcomingHint} /> : <EmptyMessage icon={CalendarX} title={m.noEarlier} text={m.noEarlierHint} />
  }

  return (
    <div>
      {groupLessonsByDay({ lessons, isNewestFirst: !isDay && view === 'EARLIER' }).map(({ day, lessons: dayLessons }) => (
        <div key={day}>
          <h3 className="border-b border-rule bg-mist px-5 py-2 text-[0.87rem] font-[650] text-ink-2">{formatLessonDay(day)}</h3>
          <ul>
            {dayLessons.map((lesson) => {
              const isPicked = picked !== null && getLessonKey(picked) === getLessonKey(lesson)
              return (
                <li key={getLessonKey(lesson)} className="border-b border-rule last:border-b-0">
                  <button
                    type="button"
                    aria-current={isPicked ? 'true' : undefined}
                    onClick={() => onPick(lesson)}
                    className={`grid w-full grid-cols-[minmax(0,1fr)] gap-1 px-5 py-3 text-left transition-colors hover:bg-mist ${isPicked ? 'bg-green-wash' : ''}`}
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 truncate font-semibold">
                        {lesson.name} · {lesson.course}
                      </span>
                      <LessonPlanChip lesson={lesson} />
                    </span>
                    <span className="tabular text-[0.9rem] text-ink-2">
                      {lesson.start_time}–{lesson.end_time}
                      {lesson.location ? ` · ${lesson.location}` : ''}
                    </span>
                    {lesson.rescheduled_from ? <span className="text-[0.85rem] text-kraft-ink">{m.movedFrom(formatLessonSlot({ day: lesson.rescheduled_from.date, time: lesson.rescheduled_from.start_time }))}</span> : null}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}

interface LessonPlanChipProps {
  lesson: LessonScheduleItem
}

/** Covered beats a set topic; a lesson with neither says so quietly */
function LessonPlanChip({ lesson }: LessonPlanChipProps) {
  const m = useMessages(lessonsPageMessages)
  if (lesson.is_covered) return <span className="flex-none rounded-full bg-green-wash px-2.5 py-0.5 text-[0.8rem] font-[650] text-green-deep">{m.covered}</span>
  if (lesson.has_topic) return <span className="flex-none rounded-full bg-kraft-wash px-2.5 py-0.5 text-[0.8rem] font-[650] text-kraft-ink">{m.planned}</span>
  return <span className="flex-none text-[0.8rem] text-ink-3">{m.notPlanned}</span>
}
