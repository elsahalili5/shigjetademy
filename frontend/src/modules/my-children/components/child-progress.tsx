import { useState } from 'react'
import { HomeSkeleton } from '#/components/HomeDetails'
import { LoadError } from '#/components/LoadError'
import { SectionCard } from '#/components/SectionCard'
import { useMyAssignments } from '#/modules/assignments/hooks/use-my-assignments'
import { AssignmentProgress } from '#/modules/my-progress/components/my-progress-page'
import { AttendanceSummary } from '#/modules/student-roster/components/student-detail-page'
import { useMyChild } from '../hooks/use-my-child'
import { MyChildGrades } from './my-child-grades'

interface ChildProgressProps {
  organizationId: string
  studentId: string
}

/** How the child is doing: their average and marks over time, where their assignments stand and their attendance; the assignment hook reads as the child inside the learning provider */
export function ChildProgress({ organizationId, studentId }: ChildProgressProps) {
  const child = useMyChild({ organizationId, studentId })
  const assignments = useMyAssignments(organizationId)
  // Fixed when the tab opens, so a due time passing doesn't reshuffle the counts under the parent
  const [now] = useState(() => new Date())

  if (child.isError || assignments.isError) {
    return (
      <LoadError
        what="progress"
        onRetry={() => {
          void child.refetch()
          void assignments.refetch()
        }}
      />
    )
  }

  return (
    <div className="grid max-w-[880px] gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
      <MyChildGrades organizationId={organizationId} studentId={studentId} />
      <SectionCard title="Assignments">{assignments.data ? <AssignmentProgress assignments={assignments.data} now={now} /> : <HomeSkeleton />}</SectionCard>
      <SectionCard title="Attendance">{child.data ? <AttendanceSummary summary={child.data.summary} /> : <HomeSkeleton />}</SectionCard>
    </div>
  )
}
