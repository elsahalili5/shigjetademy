import { Award } from 'lucide-react'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useMyGrades } from '../hooks/use-my-grades'
import { StudentGroupGrades } from './student-group-grades'
import { useMessages } from '#/lib/i18n'
import { studentGradesMessages } from './student-grades.messages'

interface StudentGradesProps {
  organizationId: string
}

/** For students: their own marks, one card per group */
export function StudentGrades({ organizationId }: StudentGradesProps) {
  const m = useMessages(studentGradesMessages)
  const grades = useMyGrades(organizationId)

  if (grades.status === 'error') return <LoadError what="grades" onRetry={() => void grades.refetch()} />
  if (!grades.data) return <SkeletonRows />
  if (grades.data.length === 0) return <EmptyMessage icon={Award} title={m.noGradesYet} text={m.marksForYourGroups} />
  return (
    <div className="grid gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
      {grades.data.map((groupGrades) => (
        <StudentGroupGrades key={groupGrades.group.id} groupGrades={groupGrades} />
      ))}
    </div>
  )
}
