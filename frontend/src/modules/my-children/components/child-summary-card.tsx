import { useState } from 'react'
import type { ReactNode } from 'react'
import { BookOpen, CalendarDays, FileQuestion, NotebookPen, TrendingUp } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { todayIn } from '@shigjetademy/shared/calendar-day'
import type { MyChild } from '@shigjetademy/shared/guardians'
import type { WeekStart } from '@shigjetademy/shared/organization-settings'
import { initials } from '#/lib/initials'
import { LearningChildProvider } from '#/lib/learning-child-provider'
import { useFormatDateTime } from '#/lib/use-format-date'
import { useMyAssignments } from '#/modules/assignments/hooks/use-my-assignments'
import { useMyTests } from '#/modules/tests/hooks/use-my-tests'
import { getTimetableWeek } from '#/modules/timetable/utils/timetable-week'
import type { TimetableItem } from '#/modules/timetable/utils/timetable-week'
import { useMyChild } from '../hooks/use-my-child'
import { getChildSummary } from '../utils/child-summary'
import { CHILD_TAB_LABELS, toChildSearch } from '../utils/child-tabs'
import type { ChildTab } from '../utils/child-tabs'
import { useMessages, localized } from '#/lib/i18n'
import { childSummaryCardMessages } from './child-summary-card.messages'

type QuickLink = {
  tab: ChildTab
  icon: LucideIcon
}

const QUICK_LINKS = [
  { tab: 'timetable', icon: CalendarDays },
  { tab: 'assignments', icon: NotebookPen },
  { tab: 'tests', icon: FileQuestion },
  { tab: 'progress', icon: TrendingUp },
  { tab: 'materials', icon: BookOpen },
] as const satisfies readonly QuickLink[]

interface ChildSummaryCardProps {
  organizationId: string
  child: MyChild
  weekStart: WeekStart
  timeZone: string
}

/** One child at a glance: today, what is due and the next test, with a way into each part of their learning; everything inside reads as that child alone */
export function ChildSummaryCard({ organizationId, child, weekStart, timeZone }: ChildSummaryCardProps) {
  const name = `${child.first_name} ${child.last_name}`

  return (
    <li className="grid content-start gap-4 rounded-card border border-rule bg-white p-5">
      <div className="flex items-center gap-3">
        <span className="grid size-12 flex-none place-items-center rounded-full bg-green-wash font-bold text-green-deep" aria-hidden="true">
          {initials(name)}
        </span>
        <h3 className="min-w-0 flex-1 font-display text-[1.25rem] leading-tight font-[680] break-words">
          <Link to="/dashboard/my-children/$studentId" params={{ studentId: child.id }} className="text-ink no-underline hover:underline">
            {name}
          </Link>
        </h3>
      </div>
      <LearningChildProvider studentId={child.id}>
        <ChildGlance organizationId={organizationId} studentId={child.id} weekStart={weekStart} timeZone={timeZone} />
      </LearningChildProvider>
      <nav aria-label={`${name}’s learning`} className="flex flex-wrap gap-2 border-t border-rule pt-4">
        {QUICK_LINKS.map(({ tab, icon: Icon }) => (
          <Link
            key={tab}
            to="/dashboard/my-children/$studentId"
            params={{ studentId: child.id }}
            search={toChildSearch(tab)}
            aria-label={`${name}: ${CHILD_TAB_LABELS[tab]}`}
            className="button button--ghost min-h-11 px-3.5 text-[0.95rem]"
          >
            <Icon size={16} strokeWidth={2} aria-hidden="true" />
            {CHILD_TAB_LABELS[tab]}
          </Link>
        ))}
      </nav>
    </li>
  )
}

interface ChildGlanceProps {
  organizationId: string
  studentId: string
  weekStart: WeekStart
  timeZone: string
}

function ChildGlance({ organizationId, studentId, weekStart, timeZone }: ChildGlanceProps) {
  const m = useMessages(childSummaryCardMessages)
  const child = useMyChild({ organizationId, studentId })
  const assignments = useMyAssignments(organizationId)
  const tests = useMyTests(organizationId)
  const formatDateTime = useFormatDateTime()
  // Fixed when the card loads, so rendering stays pure
  const [now] = useState(() => new Date())

  if (child.isError || assignments.isError || tests.isError) {
    return (
      <p className="text-ink-2" role="alert">
        {m.couldntLoad}{' '}
        <button
          type="button"
          className="font-semibold underline"
          onClick={() => {
            void child.refetch()
            void assignments.refetch()
            void tests.refetch()
          }}
        >
          {m.tryAgain}
        </button>
      </p>
    )
  }
  if (!child.data || !assignments.data || !tests.data) return <GlanceSkeleton />

  const today = todayIn(timeZone)
  const week = getTimetableWeek({ groups: child.data.groups, rescheduledLessons: child.data.rescheduled_lessons, assignments: assignments.data, tests: tests.data, weekStart, weekOffset: 0, today, timeZone })
  const summary = getChildSummary({ todayItems: week.find((day) => day.isToday)?.items ?? [], assignments: assignments.data, tests: tests.data, now })

  return (
    <div className="grid gap-4">
      <GlanceSection title={m.today}>
        {summary.today.length === 0 ? (
          <p className="text-ink-2">{m.nothingPlannedToday}</p>
        ) : (
          <ul className="grid gap-1.5">
            {summary.today.map((item) => (
              <li key={item.key} className="flex gap-2.5">
                <span className="tabular w-12 flex-none font-semibold">{item.startTime}</span>
                <span className="min-w-0 break-words">{describeItem(item)}</span>
              </li>
            ))}
          </ul>
        )}
      </GlanceSection>
      <GlanceSection title={m.dueSoon}>
        {summary.dueSoon.length === 0 ? (
          <p className="text-ink-2">{m.nothingWaitingToBe}</p>
        ) : (
          <>
            <p className="flex flex-wrap gap-2">
              {summary.overdueCount > 0 ? <span className="chip chip--coral">{m.overdueCount(summary.overdueCount)}</span> : null}
              {summary.toDoCount > 0 ? <span className="chip chip--kraft">{m.toDoCount(summary.toDoCount)}</span> : null}
            </p>
            <ul className="grid gap-1.5">
              {summary.dueSoon.map((assignment) => (
                <li key={assignment.id} className="grid leading-tight">
                  <span className="font-semibold break-words">{assignment.title}</span>
                  <span className="text-[0.93rem] text-ink-2">
                    {assignment.group.name} · {m.dueLower} <time dateTime={assignment.due_at}>{formatDateTime(assignment.due_at)}</time>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </GlanceSection>
      {summary.nextTest ? (
        <GlanceSection title={m.nextTest}>
          <p className="grid leading-tight">
            <span className="font-semibold break-words">{summary.nextTest.title}</span>
            <span className="text-[0.93rem] text-ink-2">
              {summary.nextTest.group.name} · <time dateTime={summary.nextTest.held_at}>{formatDateTime(summary.nextTest.held_at)}</time>
            </span>
          </p>
        </GlanceSection>
      ) : null}
    </div>
  )
}

const ITEM_COPY = localized({
  en: { moved: ' (moved)', due: (title: string) => `Due: ${title}`, test: (title: string) => `Test: ${title}` },
  sq: { moved: ' (zhvendosur)', due: (title: string) => `Afati: ${title}`, test: (title: string) => `Test: ${title}` },
})

const describeItem = (item: TimetableItem) => {
  switch (item.kind) {
    case 'lesson':
      return `${item.groupName} · ${item.course}${item.room ? ` · ${item.room}` : ''}${item.isMoved ? ITEM_COPY.moved : ''}`
    case 'assignment':
      return ITEM_COPY.due(item.title)
    case 'test':
      return ITEM_COPY.test(item.title)
    default: {
      const unhandled: never = item
      return unhandled
    }
  }
}

interface GlanceSectionProps {
  title: string
  children: ReactNode
}

function GlanceSection({ title, children }: GlanceSectionProps) {
  return (
    <section className="grid gap-1.5">
      <h4 className="text-[0.95rem] font-[650] text-ink-3">{title}</h4>
      {children}
    </section>
  )
}

function GlanceSkeleton() {
  const m = useMessages(childSummaryCardMessages)
  return (
    <div className="grid gap-3" aria-busy="true" aria-label={m.loadingThisChildS}>
      <span className="h-4 w-1/3 animate-pulse rounded bg-mist" />
      <span className="h-12 animate-pulse rounded bg-mist" />
      <span className="h-4 w-1/2 animate-pulse rounded bg-mist" />
    </div>
  )
}
