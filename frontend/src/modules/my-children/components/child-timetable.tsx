import type { WeekStart } from '@shigjetademy/shared/organization-settings'
import { HomeSkeleton } from '#/components/HomeDetails'
import { LoadError } from '#/components/LoadError'
import { useMyAssignments } from '#/modules/assignments/hooks/use-my-assignments'
import { useMyTests } from '#/modules/tests/hooks/use-my-tests'
import { TimetableWeekView } from '#/modules/timetable/components/timetable-week-view'
import { useMyChild } from '../hooks/use-my-child'

interface ChildTimetableProps {
  organizationId: string
  studentId: string
  weekStart: WeekStart
  timeZone: string
}

/** The child's week: their lessons, moved lessons, assignments due and tests; the assignment and test hooks read as the child inside the learning provider */
export function ChildTimetable({ organizationId, studentId, weekStart, timeZone }: ChildTimetableProps) {
  const child = useMyChild({ organizationId, studentId })
  const assignments = useMyAssignments(organizationId)
  const tests = useMyTests(organizationId)

  const handleRetry = () => {
    void child.refetch()
    void assignments.refetch()
    void tests.refetch()
  }

  if (child.isError || assignments.isError || tests.isError) return <LoadError what="timetable" onRetry={handleRetry} />
  if (!child.data || !assignments.data || !tests.data) return <HomeSkeleton />

  return (
    <div className="grid gap-4 px-[clamp(20px,3.4vw,44px)] pb-10">
      <TimetableWeekView groups={child.data.groups} rescheduledLessons={child.data.rescheduled_lessons} assignments={assignments.data} tests={tests.data} weekStart={weekStart} timeZone={timeZone} />
    </div>
  )
}
