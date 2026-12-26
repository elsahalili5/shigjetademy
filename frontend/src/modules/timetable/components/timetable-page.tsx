import { CalendarDays } from 'lucide-react'
import type { WeekStart } from '@shigjetademy/shared/organization-settings'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { HomeSkeleton } from '#/components/HomeDetails'
import { LoadError } from '#/components/LoadError'
import { CalendarFeedButton } from '#/modules/calendar-feed/components/calendar-feed-button'
import { useMyAssignments } from '#/modules/assignments/hooks/use-my-assignments'
import { useMySchool } from '#/modules/my-school/hooks/use-my-school'
import { useMyTests } from '#/modules/tests/hooks/use-my-tests'
import { TimetableWeekView } from './timetable-week-view'
import { useMessages } from '#/lib/i18n'
import { timetablePageMessages } from './timetable-page.messages'

interface TimetablePageProps {
  organizationId: string
  organizationName: string
  /** The organization's week, so the timetable starts on its first day */
  weekStart: WeekStart
  timeZone: string
}

/** A student's week: their groups' lessons, lessons moved onto a day, assignments due and tests held, with the room and lecturer; read-only */
export function TimetablePage({ organizationId, organizationName, weekStart, timeZone }: TimetablePageProps) {
  const m = useMessages(timetablePageMessages)
  const mySchool = useMySchool(organizationId)
  const assignments = useMyAssignments(organizationId)
  const tests = useMyTests(organizationId)

  const handleRetry = () => {
    void mySchool.refetch()
    void assignments.refetch()
    void tests.refetch()
  }

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={CalendarDays} title={m.timetable} subtitle={organizationName}>
        <CalendarFeedButton organizationId={organizationId} />
      </DashboardPageHeader>
      <div className="grid min-w-0 gap-4 px-[clamp(20px,3.4vw,44px)] pb-10">
        <TimetableContent
          mySchool={mySchool.data}
          assignments={assignments.data}
          tests={tests.data}
          hasError={mySchool.isError || assignments.isError || tests.isError}
          weekStart={weekStart}
          timeZone={timeZone}
          onRetry={handleRetry}
        />
      </div>
    </div>
  )
}

interface TimetableContentProps {
  mySchool: ReturnType<typeof useMySchool>['data']
  assignments: ReturnType<typeof useMyAssignments>['data']
  tests: ReturnType<typeof useMyTests>['data']
  hasError: boolean
  weekStart: WeekStart
  timeZone: string
  onRetry: () => void
}

function TimetableContent({ mySchool, assignments, tests, hasError, weekStart, timeZone, onRetry }: TimetableContentProps) {
  const m = useMessages(timetablePageMessages)
  if (hasError) return <LoadError what="timetable" onRetry={onRetry} />
  if (!mySchool || !assignments || !tests) return <HomeSkeleton />
  if (!mySchool.student) return <p className="rounded-card border border-rule p-5 text-ink-2">{m.yourSchoolHasnT}</p>

  return <TimetableWeekView groups={mySchool.groups} rescheduledLessons={mySchool.rescheduled_lessons} assignments={assignments} tests={tests} weekStart={weekStart} timeZone={timeZone} />
}
