import { Award } from 'lucide-react'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { GroupGrades } from './group-grades'
import { StudentGrades } from './student-grades'
import { useMessages } from '#/lib/i18n'
import { gradesPageMessages } from './grades-page.messages'

interface GradesPageProps {
  organizationId: string
  organizationName: string
  isStudent: boolean
}

/** A read-only gradebook filled in from marked assignments and recorded tests: lecturers and staff read a group's, students their own */
export function GradesPage({ organizationId, organizationName, isStudent }: GradesPageProps) {
  const m = useMessages(gradesPageMessages)
  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={Award} title={m.grades} subtitle={m.subtitle({ organization: organizationName, isStudent })} />
      {isStudent ? <StudentGrades organizationId={organizationId} /> : <GroupGrades organizationId={organizationId} />}
    </div>
  )
}
