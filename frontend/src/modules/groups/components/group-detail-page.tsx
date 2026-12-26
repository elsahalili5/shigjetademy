import { UsersRound } from 'lucide-react'
import { todayIn } from '@shigjetademy/shared/calendar-day'
import type { Group } from '@shigjetademy/shared/groups'
import { isApiError } from '#/api/client'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { EmptyMessage } from '#/components/EmptyMessage'
import { Detail } from '#/components/HomeDetails'
import { LoadError } from '#/components/LoadError'
import { SectionCard } from '#/components/SectionCard'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { isCoursesManager } from '#/modules/courses/utils/permissions'
import { useGroup } from '../hooks/use-group'
import { useGroupLecturerOptions } from '../hooks/use-group-lecturer-options'
import { getEnrolmentCountLabel } from '../utils/enrolment-count'
import { getScheduleEntryKey, getScheduleEntryLabel } from '../utils/schedule-label'
import { GroupLecturersContent } from './group-lecturers-content'
import { GroupLessonPlansSection } from './group-lesson-plans-section'
import { GroupReschedulesSection } from './group-reschedules-section'
import { GroupStudentsSection } from './group-students-section'
import { localized, useMessages } from '#/lib/i18n'
import { groupDetailPageMessages } from './group-detail-page.messages'

// A malformed id is refused as invalid; to the person it is a group that doesn't exist
const NOT_FOUND_STATUSES = [400, 404]

const SEATS = localized({
  en: { count: (capacity: number) => (capacity === 1 ? '1 seat' : `${capacity} seats`) },
  sq: { count: (capacity: number) => (capacity === 1 ? '1 vend' : `${capacity} vende`) },
})

const getSeats = (capacity: number) => SEATS.count(capacity)

interface GroupDetailPageProps {
  organizationId: string
  groupId: string
  /** The organization's time zone, for what counts as today */
  timeZone: string
}

/** Everything about one group: its details, its weekly schedule, its moved lessons and who teaches and covers it */
export function GroupDetailPage({ organizationId, groupId, timeZone }: GroupDetailPageProps) {
  const m = useMessages(groupDetailPageMessages)
  const group = useGroup({ organizationId, groupId })
  const isNotFound = isApiError(group.error) && NOT_FOUND_STATUSES.includes(group.error.response?.status ?? 0)

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader
        icon={UsersRound}
        title={group.data?.name ?? m.group}
        subtitle={group.data ? `${group.data.course.name} · ${group.data.academic_year.name}` : m.aClassYouRun}
        backTo={{ to: '/dashboard/groups', label: m.backToGroups }}
      />
      <div className="grid max-w-[880px] min-w-0 gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        <GroupDetailContent organizationId={organizationId} group={group.data} status={group.status} isNotFound={isNotFound} timeZone={timeZone} onRetry={() => void group.refetch()} />
      </div>
    </div>
  )
}

interface GroupDetailContentProps {
  organizationId: string
  group?: Group
  status: 'pending' | 'error' | 'success'
  isNotFound: boolean
  timeZone: string
  onRetry: () => void
}

function GroupDetailContent({ organizationId, group, status, isNotFound, timeZone, onRetry }: GroupDetailContentProps) {
  const m = useMessages(groupDetailPageMessages)
  const membership = useActiveMembership()
  // Timetable admins read the group and move its lessons; its students and lecturers stay with course managers
  const canManage = isCoursesManager(membership)

  // A failed refetch, like the one after enrolling, keeps the page that's already loaded
  if (!group) {
    if (isNotFound) return <EmptyMessage icon={UsersRound} title={m.groupNotFound} text={m.itMayBelongTo} />
    if (status === 'error') return <LoadError what="group" onRetry={onRetry} />
    return <SkeletonRows />
  }

  return (
    <>
      <SectionCard title={m.details}>
        <dl className="grid grid-cols-2 gap-4 px-5 py-4 max-[560px]:grid-cols-1">
          <Detail term={m.course}>{group.course.name}</Detail>
          <Detail term={m.schoolYear}>{group.academic_year.name}</Detail>
          <Detail term={m.term}>{group.academic_term?.name ?? <NotSet text={m.noTerm} />}</Detail>
          <Detail term={m.room}>{group.room?.name ?? <NotSet text={m.noRoom} />}</Detail>
          <Detail term={m.capacity}>{group.capacity === null ? <NotSet text={m.noLimit} /> : getSeats(group.capacity)}</Detail>
          <Detail term={m.students}>
            <span className="tabular">{getEnrolmentCountLabel(group)}</span>
          </Detail>
        </dl>
      </SectionCard>
      <SectionCard title={m.schedule}>
        <GroupSchedule group={group} />
      </SectionCard>
      <GroupReschedulesSection organizationId={organizationId} group={group} timeZone={timeZone} />
      {canManage ? (
        <>
          <GroupLessonPlansSection organizationId={organizationId} groupId={group.id} today={todayIn(timeZone)} />
          <SectionCard title={m.students}>
            <GroupStudentsSection organizationId={organizationId} group={group} />
          </SectionCard>
          <SectionCard title={m.lecturers}>
            <GroupLecturersSection organizationId={organizationId} group={group} timeZone={timeZone} />
          </SectionCard>
        </>
      ) : null}
    </>
  )
}

interface GroupScheduleProps {
  group: Group
}

/** The weekly days and times, in the organization's week as the server orders them */
function GroupSchedule({ group }: GroupScheduleProps) {
  const m = useMessages(groupDetailPageMessages)
  if (group.schedule.length === 0) return <p className="px-5 py-4 text-ink-2">{m.noSchedule}</p>
  return (
    <ul className="grid" aria-label={m.schedule}>
      {group.schedule.map((entry) => (
        <li key={getScheduleEntryKey(entry)} className="tabular border-b border-rule px-5 py-3 last:border-b-0">
          {getScheduleEntryLabel(entry)}
        </li>
      ))}
    </ul>
  )
}

interface GroupLecturersSectionProps {
  organizationId: string
  group: Group
  timeZone: string
}

function GroupLecturersSection({ organizationId, group, timeZone }: GroupLecturersSectionProps) {
  const lecturers = useGroupLecturerOptions({ organizationId })
  return <GroupLecturersContent organizationId={organizationId} group={group} lecturers={lecturers.data ?? []} timeZone={timeZone} />
}

interface NotSetProps {
  text: string
}

function NotSet({ text }: NotSetProps) {
  return <span className="font-normal text-ink-2">{text}</span>
}
