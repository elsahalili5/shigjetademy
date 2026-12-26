import { useState } from 'react'
import { UserRound } from 'lucide-react'
import { getLecturerName } from '@shigjetademy/shared/lecturers'
import { isApiError } from '#/api/client'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useLecturerPerformance } from '../hooks/use-lecturer-performance'
import { LecturerPerformanceReport } from './lecturer-performance-report'
import { useMessages } from '#/lib/i18n'
import { lecturerPerformancePageMessages } from './lecturer-performance-page.messages'

// A malformed id is refused as invalid; to the member it is a lecturer that doesn't exist
const NOT_FOUND_STATUSES = [400, 404]

interface LecturerPerformancePageProps {
  organizationId: string
  lecturerId: string
}

/** One lecturer's teaching for staff: sessions, registers, marking and their groups' outcomes in a term */
export function LecturerPerformancePage({ organizationId, lecturerId }: LecturerPerformancePageProps) {
  const m = useMessages(lecturerPerformancePageMessages)
  const [termId, setTermId] = useState<string | null>(null)
  const performance = useLecturerPerformance({ organizationId, lecturerId, termId })
  const isNotFound = isApiError(performance.error) && NOT_FOUND_STATUSES.includes(performance.error.response?.status ?? 0)

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader
        icon={UserRound}
        title={performance.data ? getLecturerName(performance.data.lecturer) : m.lecturer}
        subtitle={m.teachingRegistersMarkingAnd}
        backTo={{ to: '/dashboard/lecturers', label: m.backToLecturers }}
      />
      <div className="grid max-w-[1040px] min-w-0 gap-5 px-[clamp(20px,3.4vw,44px)] pb-10 *:min-w-0">
        <LecturerPerformanceContent performance={performance} termId={termId} onTermPick={setTermId} isNotFound={isNotFound} />
      </div>
    </div>
  )
}

interface LecturerPerformanceContentProps {
  performance: ReturnType<typeof useLecturerPerformance>
  termId: string | null
  onTermPick: (termId: string) => void
  isNotFound: boolean
}

function LecturerPerformanceContent({ performance, termId, onTermPick, isNotFound }: LecturerPerformanceContentProps) {
  const m = useMessages(lecturerPerformancePageMessages)
  if (!performance.data) {
    if (isNotFound) return <EmptyMessage icon={UserRound} title={m.lecturerNotFound} text={m.theyMayHaveBeen} />
    if (performance.status === 'error') return <LoadError what={m.lecturerSPerformance} onRetry={() => void performance.refetch()} />
    return <SkeletonRows />
  }
  return <LecturerPerformanceReport performance={performance.data} pickedTermId={termId} onTermPick={onTermPick} subject="they" />
}
