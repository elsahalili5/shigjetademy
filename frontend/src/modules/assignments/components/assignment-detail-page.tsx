import { NotebookPen } from 'lucide-react'
import type { AssignmentDetail } from '@shigjetademy/shared/assignments'
import { isApiError } from '#/api/client'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SectionCard } from '#/components/SectionCard'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useFormatDateTime } from '#/lib/use-format-date'
import { useAssignmentDetail } from '../hooks/use-assignment-detail'
import { getNoLateHandInsLabel, getPointsLabel } from '../utils/points'
import { AssignmentFileDownload } from './assignment-file-download'
import { HandInRow } from './hand-in-row'
import { useMessages } from '#/lib/i18n'
import { assignmentDetailPageMessages } from './assignment-detail-page.messages'

// A malformed id is refused as invalid; to the person it is an assignment that doesn't exist
const NOT_FOUND_STATUSES = [400, 404]

interface AssignmentDetailPageProps {
  organizationId: string
  assignmentId: string
}

/** One assignment for its setters: what was set, and every student of the group with their hand-in */
export function AssignmentDetailPage({ organizationId, assignmentId }: AssignmentDetailPageProps) {
  const m = useMessages(assignmentDetailPageMessages)
  const formatDateTime = useFormatDateTime()
  const detail = useAssignmentDetail({ organizationId, assignmentId })
  const isNotFound = isApiError(detail.error) && NOT_FOUND_STATUSES.includes(detail.error.response?.status ?? 0)

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader
        icon={NotebookPen}
        title={detail.data?.title ?? m.assignment}
        subtitle={detail.data ? m.subtitle({ group: detail.data.group.name, course: detail.data.group.course_name, due: formatDateTime(detail.data.due_at) }) : m.homeworkForAGroup}
        backTo={{ to: '/dashboard/assignments', label: m.backToAssignments }}
      />
      <div className="grid max-w-[880px] min-w-0 gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        <AssignmentDetailContent organizationId={organizationId} detail={detail.data} status={detail.status} isNotFound={isNotFound} onRetry={() => void detail.refetch()} />
      </div>
    </div>
  )
}

interface AssignmentDetailContentProps {
  organizationId: string
  detail?: AssignmentDetail
  status: 'pending' | 'error' | 'success'
  isNotFound: boolean
  onRetry: () => void
}

function AssignmentDetailContent({ organizationId, detail, status, isNotFound, onRetry }: AssignmentDetailContentProps) {
  const m = useMessages(assignmentDetailPageMessages)
  if (!detail) {
    if (isNotFound) return <EmptyMessage icon={NotebookPen} title={m.assignmentNotFound} text={m.itMayHaveBeen} />
    if (status === 'error') return <LoadError what="assignment" onRetry={onRetry} />
    return <SkeletonRows />
  }

  return (
    <>
      <SectionCard title={m.instructions}>
        <div className="grid gap-3 px-5 py-4">
          <p className="flex flex-wrap gap-x-3 text-[0.93rem] text-ink-2">
            <span>{getPointsLabel(detail.max_points)}</span>
            {detail.accepts_late_hand_ins ? null : <span>{getNoLateHandInsLabel()}</span>}
          </p>
          <p className="whitespace-pre-wrap break-words">{detail.instructions}</p>
          {detail.file ? <AssignmentFileDownload organizationId={organizationId} target={{ kind: 'assignment', assignmentId: detail.id }} file={detail.file} /> : null}
        </div>
      </SectionCard>
      <SectionCard title={m.handIns}>
        {detail.hand_ins.length === 0 ? (
          <EmptyMessage icon={NotebookPen} title={m.noStudentsInThis} text={m.studentsEnrolledInThe} />
        ) : (
          <ul aria-label={m.handIns}>
            {detail.hand_ins.map((row) => (
              <HandInRow key={row.student.id} organizationId={organizationId} assignmentId={detail.id} maxPoints={detail.max_points} canMark={detail.can_edit} row={row} />
            ))}
          </ul>
        )}
      </SectionCard>
    </>
  )
}
