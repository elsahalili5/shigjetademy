import { useState } from 'react'
import { FileText, TrendingUp } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import type { StudentAssignment } from '@shigjetademy/shared/assignments'
import type { StudentGroupGrades } from '@shigjetademy/shared/grades'
import type { MyAttendance } from '@shigjetademy/shared/students'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { Detail } from '#/components/HomeDetails'
import { LoadError } from '#/components/LoadError'
import { SectionCard } from '#/components/SectionCard'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useMyAssignments } from '#/modules/assignments/hooks/use-my-assignments'
import { formatGradeAverage } from '#/modules/grades/utils/format-grade-average'
import { useMyGrades } from '#/modules/grades/hooks/use-my-grades'
import { AverageMeter } from '#/modules/performance/components/average-meter'
import { BelowPassMarkFlag } from '#/modules/performance/components/below-pass-mark-flag'
import { GradeTrendChart } from '#/modules/performance/components/grade-trend-chart'
import { OverallAverage } from '#/modules/performance/components/overall-average'
import { getGradePoints, isBelowPassMark } from '#/modules/performance/utils/report-charts'
import { AttendanceSummary } from '#/modules/student-roster/components/student-detail-page'
import { useMyAttendance } from '../hooks/use-my-attendance'
import { getWorkSummary } from '../utils/work-summary'
import { useMessages } from '#/lib/i18n'
import { myProgressPageMessages } from './my-progress-page.messages'

interface MyProgressPageProps {
  organizationId: string
  organizationName: string
}

/** A student's own progress: their average and marks over time, how each group is going, their assignments and their attendance; read-only */
export function MyProgressPage({ organizationId, organizationName }: MyProgressPageProps) {
  const m = useMessages(myProgressPageMessages)
  const grades = useMyGrades(organizationId)
  const assignments = useMyAssignments(organizationId)
  const attendance = useMyAttendance(organizationId)
  // Fixed when the page opens, so a due time passing doesn't reshuffle the counts under the student
  const [now] = useState(() => new Date())

  const handleRetry = () => {
    void grades.refetch()
    void assignments.refetch()
    void attendance.refetch()
  }

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={TrendingUp} title={m.myProgress} subtitle={organizationName}>
        <Link className="button button--ghost min-h-11 px-4 text-base" to="/dashboard/report-card">
          <FileText size={17} strokeWidth={2} aria-hidden="true" />
          {m.reportCard}
        </Link>
      </DashboardPageHeader>
      <div className="grid gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        <MyProgressContent
          grades={grades.data}
          assignments={assignments.data}
          attendance={attendance.data}
          now={now}
          hasError={grades.isError || assignments.isError || attendance.isError}
          onRetry={handleRetry}
        />
      </div>
    </div>
  )
}

interface MyProgressContentProps {
  grades: StudentGroupGrades[] | undefined
  assignments: StudentAssignment[] | undefined
  attendance: MyAttendance | undefined
  now: Date
  hasError: boolean
  onRetry: () => void
}

function MyProgressContent({ grades, assignments, attendance, now, hasError, onRetry }: MyProgressContentProps) {
  const m = useMessages(myProgressPageMessages)
  if (hasError) return <LoadError what="progress" onRetry={onRetry} />
  if (!grades || !assignments || !attendance) return <SkeletonRows />

  return (
    <>
      <OverallAverage groups={grades} />
      <GradeTrendChart points={getGradePoints(grades)} />
      <SectionCard title={m.yourGroups}>
        <GroupAverages groups={grades} />
      </SectionCard>
      <SectionCard title={m.assignments}>
        <AssignmentProgress assignments={assignments} now={now} />
      </SectionCard>
      <SectionCard title={m.attendance}>
        <AttendanceSummary summary={attendance.summary} />
      </SectionCard>
    </>
  )
}

interface GroupAveragesProps {
  groups: StudentGroupGrades[]
}

function GroupAverages({ groups }: GroupAveragesProps) {
  const m = useMessages(myProgressPageMessages)
  if (groups.length === 0) return <p className="px-5 py-4 text-ink-2">{m.youArenTIn}</p>

  return (
    <ul className="grid">
      {groups.map(({ group, average }) => (
        <li key={group.id} className="grid gap-2 border-b border-rule px-5 py-3 last:border-b-0">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span className="font-semibold">
              {group.name} · {group.course_name}
            </span>
            <span className="flex items-center gap-2 font-semibold text-ink-2 tabular-nums">
              {average && isBelowPassMark(average) ? <BelowPassMarkFlag /> : null}
              {average ? formatGradeAverage(average) : m.noAverageYet}
            </span>
          </div>
          {average ? <AverageMeter average={average} size="card" /> : null}
        </li>
      ))}
    </ul>
  )
}

interface AssignmentProgressProps {
  assignments: StudentAssignment[]
  now: Date
}

/** Where the student's assignments stand, in four counts; a guardian reads the same for a child */
export function AssignmentProgress({ assignments, now }: AssignmentProgressProps) {
  const m = useMessages(myProgressPageMessages)
  if (assignments.length === 0) return <p className="px-5 py-4 text-ink-2">{m.noAssignmentsYet}</p>
  const summary = getWorkSummary({ assignments, now })

  return (
    <dl className="grid grid-cols-2 gap-4 px-5 py-4 sm:grid-cols-4">
      <Detail term={m.toDo}>
        <span className="tabular">{summary.toDo}</span>
      </Detail>
      <Detail term={m.overdue}>
        <span className="tabular">{summary.overdue}</span>
      </Detail>
      <Detail term={m.waitingMark}>
        <span className="tabular">{summary.handedIn}</span>
      </Detail>
      <Detail term={m.markedTerm}>
        <span className="tabular">{summary.marked}</span>
      </Detail>
    </dl>
  )
}
