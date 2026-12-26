import { UsersRound } from 'lucide-react'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useGroupReport } from '../hooks/use-group-report'
import { isNotFoundError } from '../utils/not-found'
import { AverageBandsChart } from './average-bands-chart'
import { GroupReportTable } from './group-report-table'
import { useMessages } from '#/lib/i18n'
import { groupReportMessages } from './group-report.messages'

interface GroupReportProps {
  organizationId: string
  groupId: string
  termId: string | null
}

/** One group's students for the term, or why there is nothing to show */
export function GroupReport({ organizationId, groupId, termId }: GroupReportProps) {
  const m = useMessages(groupReportMessages)
  const report = useGroupReport({ organizationId, groupId, termId })

  if (report.status === 'error' && isNotFoundError(report.error)) return <EmptyMessage icon={UsersRound} title={m.groupNotFound} text={m.itIsnTOne} />
  if (report.status === 'error') return <LoadError what={m.groupSReport} onRetry={() => void report.refetch()} />
  if (!report.data) return <SkeletonRows />
  if (report.data.students.length === 0) return <EmptyMessage icon={UsersRound} title={m.noStudentsInThis} text={m.studentsEnrolledInThe} />
  return (
    <>
      <AverageBandsChart students={report.data.students} />
      <GroupReportTable report={report.data} />
    </>
  )
}
