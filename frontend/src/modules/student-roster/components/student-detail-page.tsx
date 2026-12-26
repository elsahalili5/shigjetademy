import { CalendarX, UserRound } from 'lucide-react'
import type { StudentAttendanceSummary, StudentRosterDetail } from '@shigjetademy/shared/student-roster'
import { getStudentName } from '@shigjetademy/shared/students'
import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { isApiError } from '#/api/client'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import type { DashboardPageHeaderBackTo } from '#/components/DashboardPageHeader'
import { Detail } from '#/components/HomeDetails'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SectionCard } from '#/components/SectionCard'
import { SkeletonRows } from '#/components/SkeletonRows'
import { ATTENDANCE_STATUS_CHIPS, ATTENDANCE_STATUS_LABELS } from '#/modules/attendance/utils/status-labels'
import { useFormatDay } from '#/lib/use-format-date'
import { useStudentRosterDetail } from '../hooks/use-student-roster-detail'
import { useMessages, localized } from '#/lib/i18n'
import { studentDetailPageMessages } from './student-detail-page.messages'

// A malformed id is refused as invalid; to the person it is a student that doesn't exist or isn't theirs
const NOT_FOUND_STATUSES = [400, 404, 403]

/** Who opened the page: a lecturer from My students, the owner or an admin from Students, or a guardian from My children */
export type StudentDetailViewer = 'MANAGER' | 'TEACHER' | 'GUARDIAN'

type StudentDetailCopy = {
  subtitle: string
  backTo: DashboardPageHeaderBackTo
  notFound: string
  noGroups: string
  noHistory: string
}

const STUDENT_DETAIL_COPY = localized({
  en: {
    MANAGER: {
      subtitle: 'Their groups and attendance.',
      backTo: { to: '/dashboard/students', label: 'Back to Students' },
      notFound: 'This student isn’t in your organization, or the link is old.',
      noGroups: 'Not in any group.',
      noHistory: 'Marks from any of their groups will show up here.',
    },
    TEACHER: {
      subtitle: 'Their attendance in the groups you teach.',
      backTo: { to: '/dashboard/my-students', label: 'Back to Students' },
      notFound: 'They may not be in one of your groups, or the link is old.',
      noGroups: 'No groups with you right now.',
      noHistory: 'Marks from the groups you teach will show up here.',
    },
    GUARDIAN: {
      subtitle: 'Their groups, timetable and attendance.',
      backTo: { to: '/dashboard/my-children', label: 'Back to My children' },
      notFound: 'This child isn’t linked to you, or the link is old.',
      noGroups: 'Not in any group right now.',
      noHistory: 'Marks from their groups will show up here.',
    },
  } satisfies Record<StudentDetailViewer, StudentDetailCopy>,
  sq: {
    MANAGER: {
      subtitle: 'Grupet dhe prezenca e tyre.',
      backTo: { to: '/dashboard/students', label: 'Kthehu te Nxënësit' },
      notFound: 'Ky nxënës nuk është në organizatën tuaj, ose lidhja është e vjetër.',
      noGroups: 'Në asnjë grup.',
      noHistory: 'Shënimet nga cilido prej grupeve të tyre do të shfaqen këtu.',
    },
    TEACHER: {
      subtitle: 'Prezenca e tyre në grupet ku jepni mësim.',
      backTo: { to: '/dashboard/my-students', label: 'Kthehu te Nxënësit' },
      notFound: 'Mund të mos jenë në një nga grupet tuaja, ose lidhja është e vjetër.',
      noGroups: 'Tani asnjë grup me ju.',
      noHistory: 'Shënimet nga grupet ku jepni mësim do të shfaqen këtu.',
    },
    GUARDIAN: {
      subtitle: 'Grupet, orari dhe prezenca e tyre.',
      backTo: { to: '/dashboard/my-children', label: 'Kthehu te Fëmijët e mi' },
      notFound: 'Ky fëmijë nuk është i lidhur me ju, ose lidhja është e vjetër.',
      noGroups: 'Tani në asnjë grup.',
      noHistory: 'Shënimet nga grupet e tyre do të shfaqen këtu.',
    },
  },
})

interface StudentDetailPageProps {
  organizationId: string
  studentId: string
  viewer: Exclude<StudentDetailViewer, 'GUARDIAN'>
  /** Sections only this viewer has, like Guardians, shown under Groups once the student has loaded */
  renderExtraSections?: (detail: StudentRosterDetail) => ReactNode
}

/** One student's groups this staff viewer may read, and their attendance in them */
export function StudentDetailPage({ organizationId, studentId, viewer, renderExtraSections }: StudentDetailPageProps) {
  const detail = useStudentRosterDetail({ organizationId, studentId })
  return <StudentDetailView detail={detail} viewer={viewer} renderExtraSections={renderExtraSections} />
}

interface StudentDetailViewProps<TDetail extends StudentRosterDetail> {
  detail: UseQueryResult<TDetail>
  viewer: StudentDetailViewer
  /** Shown between the header and the sections, like a guardian's child switcher and tabs */
  belowHeader?: ReactNode
  renderExtraSections?: (detail: TDetail) => ReactNode
}

/** The student detail layout over any viewer's answer: header, groups, the viewer's own sections, then attendance */
export function StudentDetailView<TDetail extends StudentRosterDetail>({ detail, viewer, belowHeader, renderExtraSections }: StudentDetailViewProps<TDetail>) {
  const m = useMessages(studentDetailPageMessages)
  const copy = STUDENT_DETAIL_COPY[viewer]
  const isNotFound = isApiError(detail.error) && NOT_FOUND_STATUSES.includes(detail.error.response?.status ?? 0)

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={UserRound} title={detail.data ? getStudentName(detail.data.student) : m.student} subtitle={copy.subtitle} backTo={copy.backTo} />
      <div className="grid max-w-[880px] min-w-0 gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        {belowHeader}
        <StudentDetailContent detail={detail} isNotFound={isNotFound} copy={copy} renderExtraSections={renderExtraSections} />
      </div>
    </div>
  )
}

interface StudentDetailContentProps<TDetail extends StudentRosterDetail> {
  detail: UseQueryResult<TDetail>
  isNotFound: boolean
  copy: StudentDetailCopy
  renderExtraSections?: (detail: TDetail) => ReactNode
}

function StudentDetailContent<TDetail extends StudentRosterDetail>({ detail, isNotFound, copy, renderExtraSections }: StudentDetailContentProps<TDetail>) {
  const m = useMessages(studentDetailPageMessages)
  if (!detail.data) {
    if (isNotFound) return <EmptyMessage icon={UserRound} title={m.studentNotFound} text={copy.notFound} />
    if (detail.status === 'error') return <LoadError what="student" onRetry={() => void detail.refetch()} />
    return <SkeletonRows />
  }

  return (
    <>
      <SectionCard title={m.groups}>
        <GroupChips groups={detail.data.groups} emptyText={copy.noGroups} />
      </SectionCard>
      {renderExtraSections?.(detail.data)}
      <SectionCard title={m.attendanceRate}>
        <AttendanceSummary summary={detail.data.summary} />
      </SectionCard>
      <SectionCard title={m.attendanceHistory}>
        <AttendanceHistory detail={detail.data} emptyText={copy.noHistory} />
      </SectionCard>
    </>
  )
}

interface GroupChipsProps {
  groups: StudentRosterDetail['groups']
  emptyText: string
}

function GroupChips({ groups, emptyText }: GroupChipsProps) {
  if (groups.length === 0) return <p className="px-5 py-4 text-ink-2">{emptyText}</p>
  return (
    <ul className="flex flex-wrap gap-2 px-5 py-4">
      {groups.map((group) => (
        <li key={group.id} className="chip chip--navy">
          {group.name}
        </li>
      ))}
    </ul>
  )
}

interface AttendanceSummaryProps {
  summary: StudentAttendanceSummary
}

/** The attendance rate as a bar with the counts under it, for any viewer */
export function AttendanceSummary({ summary }: AttendanceSummaryProps) {
  const m = useMessages(studentDetailPageMessages)
  if (summary.rate === null) {
    return <p className="px-5 py-4 text-ink-2">{m.noAttendanceRecordedYet}</p>
  }
  return (
    <div className="grid gap-4 px-5 py-4">
      <AttendanceBar summary={summary} />
      <dl className="grid grid-cols-2 gap-4 max-[560px]:grid-cols-1 sm:grid-cols-4">
        <Detail term={m.rate}>
          <span className="tabular">{summary.rate}%</span>
        </Detail>
        <Detail term={ATTENDANCE_STATUS_LABELS.PRESENT}>
          <span className="tabular">{summary.present}</span>
        </Detail>
        <Detail term={ATTENDANCE_STATUS_LABELS.TARDY}>
          <span className="tabular">{summary.tardy}</span>
        </Detail>
        <Detail term={ATTENDANCE_STATUS_LABELS.ABSENT}>
          <span className="tabular">{summary.absent}</span>
        </Detail>
      </dl>
    </div>
  )
}

/** Present, tardy and absent as one proportional bar, next to the counts it summarises rather than standing in for them */
function AttendanceBar({ summary }: AttendanceSummaryProps) {
  const total = summary.present + summary.tardy + summary.absent
  if (total === 0) return null
  const widthOf = (count: number) => `${(count / total) * 100}%`
  return (
    <div
      className="flex h-2 w-full overflow-hidden rounded-full bg-mist"
      role="img"
      aria-label={`${summary.present} ${ATTENDANCE_STATUS_LABELS.PRESENT.toLowerCase()}, ${summary.tardy} ${ATTENDANCE_STATUS_LABELS.TARDY.toLowerCase()}, ${summary.absent} ${ATTENDANCE_STATUS_LABELS.ABSENT.toLowerCase()}`}
    >
      {summary.present > 0 ? <span className="bg-green-deep" style={{ width: widthOf(summary.present) }} /> : null}
      {summary.tardy > 0 ? <span className="bg-kraft-deep" style={{ width: widthOf(summary.tardy) }} /> : null}
      {summary.absent > 0 ? <span className="bg-coral-deep" style={{ width: widthOf(summary.absent) }} /> : null}
    </div>
  )
}

interface AttendanceHistoryProps {
  detail: StudentRosterDetail
  emptyText: string
}

function AttendanceHistory({ detail, emptyText }: AttendanceHistoryProps) {
  const m = useMessages(studentDetailPageMessages)
  const formatDay = useFormatDay()
  if (detail.attendance.length === 0) {
    return <EmptyMessage icon={CalendarX} title={m.noAttendanceRecordedYet2} text={emptyText} />
  }
  return (
    <ul aria-label={m.attendanceHistory}>
      {detail.attendance.map((entry) => (
        <li key={`${entry.group.id}-${entry.date}-${entry.start_time}`} className="flex flex-wrap items-center justify-between gap-2 border-b border-rule px-5 py-3.5 last:border-b-0">
          <span className="grid gap-0.5 leading-tight">
            <span className="tabular font-semibold">
              {formatDay(entry.date)}, {entry.start_time}
            </span>
            <span className="text-[0.88rem] text-ink-3">{entry.group.name}</span>
          </span>
          <span className={`chip ${ATTENDANCE_STATUS_CHIPS[entry.status]}`}>{ATTENDANCE_STATUS_LABELS[entry.status]}</span>
        </li>
      ))}
    </ul>
  )
}
