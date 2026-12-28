import type { ReactNode } from 'react'
import { UserRound } from 'lucide-react'
import type { MyChildDetail } from '@shigjetademy/shared/guardians'
import { getStudentName } from '@shigjetademy/shared/students'
import type { WeekStart } from '@shigjetademy/shared/organization-settings'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { LearningChildProvider } from '#/lib/learning-child-provider'
import { StudentAssignments } from '#/modules/assignments/components/student-assignments'
import { MaterialsBrowser } from '#/modules/materials/components/materials-page'
import { MyInvoices } from '#/modules/payments/components/my-invoices'
import { IssuedCertificates } from '#/modules/performance/components/issued-certificates'
import { StudentTests } from '#/modules/tests/components/student-tests'
import { PaymentTerms } from '#/components/PaymentTerms'
import { RescheduledLessons } from '#/components/RescheduledLessons'
import { SectionCard } from '#/components/SectionCard'
import { StudentDocumentsSection } from '#/modules/student-documents/components/student-documents-section'
import { getScheduleLabel } from '#/modules/groups/utils/schedule-label'
import { StudentDetailView } from '#/modules/student-roster/components/student-detail-page'
import { useMyChild } from '../hooks/use-my-child'
import { useMyChildNotes } from '../hooks/use-my-child-notes'
import type { ChildTab } from '../utils/child-tabs'
import { ChildNavigation } from './child-navigation'
import { ChildProgress } from './child-progress'
import { ChildTimetable } from './child-timetable'
import { MyChildNotes } from './my-child-notes'
import { useMessages } from '#/lib/i18n'
import { myChildPageMessages } from './my-child-page.messages'

interface MyChildPageProps {
  organizationId: string
  studentId: string
  tab: ChildTab
  /** The organization's week and time zone, for the child's timetable */
  weekStart: WeekStart
  timeZone: string
}

/** One linked child as their guardian reads it: an overview, then their timetable, assignments, tests and materials as the child sees them, read-only apart from handing in */
export function MyChildPage({ organizationId, studentId, tab, weekStart, timeZone }: MyChildPageProps) {
  const navigation = <ChildNavigation organizationId={organizationId} studentId={studentId} tab={tab} />

  if (tab === 'overview') return <ChildOverview organizationId={organizationId} studentId={studentId} belowHeader={navigation} />

  return (
    <LearningChildProvider studentId={studentId}>
      <ChildLearning organizationId={organizationId} studentId={studentId} tab={tab} weekStart={weekStart} timeZone={timeZone} navigation={navigation} />
    </LearningChildProvider>
  )
}

interface ChildOverviewProps {
  organizationId: string
  studentId: string
  belowHeader: ReactNode
}

function ChildOverview({ organizationId, studentId, belowHeader }: ChildOverviewProps) {
  const m = useMessages(myChildPageMessages)
  const child = useMyChild({ organizationId, studentId })
  const notes = useMyChildNotes({ organizationId, studentId })

  const renderSections = (detail: MyChildDetail): ReactNode => (
    <>
      <SectionCard title={m.weeklySchedule}>
        <WeeklySchedule groups={detail.groups} />
      </SectionCard>
      <MyChildNotes notes={notes} />
      <SectionCard title={m.rescheduledLessons}>
        <RescheduledLessons lessons={detail.rescheduled_lessons} />
      </SectionCard>
      <StudentDocumentsSection organizationId={organizationId} scope={{ kind: 'CHILD', studentId }} forWhom={getStudentName(detail.student)} />
    </>
  )

  return <StudentDetailView detail={child} viewer="GUARDIAN" belowHeader={belowHeader} renderExtraSections={renderSections} />
}

interface ChildLearningProps {
  organizationId: string
  studentId: string
  tab: Exclude<ChildTab, 'overview'>
  weekStart: WeekStart
  timeZone: string
  navigation: ReactNode
}

/** One tab of the child's learning, under their name; everything inside reads and hands in as that child alone */
function ChildLearning({ organizationId, studentId, tab, weekStart, timeZone, navigation }: ChildLearningProps) {
  const m = useMessages(myChildPageMessages)
  const child = useMyChild({ organizationId, studentId })
  const name = child.data ? `${child.data.student.first_name} ${child.data.student.last_name}` : m.child

  return (
    // Only the certificate prints, on its own page
    <div className="flex h-full min-w-0 flex-col overflow-y-auto print:h-auto print:overflow-visible">
      <div className="print:hidden">
        <DashboardPageHeader icon={UserRound} title={name} subtitle={m.theirLessonsAssignmentsTests} backTo={{ to: '/dashboard/my-children', label: m.backToMyChildren }} />
        <div className="px-[clamp(20px,3.4vw,44px)] pb-5">{navigation}</div>
      </div>
      <ChildTabContent organizationId={organizationId} studentId={studentId} tab={tab} weekStart={weekStart} timeZone={timeZone} />
    </div>
  )
}

interface ChildTabContentProps {
  organizationId: string
  studentId: string
  tab: Exclude<ChildTab, 'overview'>
  weekStart: WeekStart
  timeZone: string
}

function ChildTabContent({ organizationId, studentId, tab, weekStart, timeZone }: ChildTabContentProps) {
  switch (tab) {
    case 'timetable':
      return <ChildTimetable organizationId={organizationId} studentId={studentId} weekStart={weekStart} timeZone={timeZone} />
    case 'assignments':
      return <StudentAssignments organizationId={organizationId} />
    case 'tests':
      return <StudentTests organizationId={organizationId} />
    case 'progress':
      return <ChildProgress organizationId={organizationId} studentId={studentId} />
    case 'materials':
      return <MaterialsBrowser organizationId={organizationId} />
    case 'payments':
      return <MyInvoices organizationId={organizationId} />
    case 'certificates':
      return (
        <div className="px-[clamp(20px,3.4vw,44px)] pb-10 print:p-0">
          <IssuedCertificates organizationId={organizationId} />
        </div>
      )
    default: {
      const unhandled: never = tab
      return unhandled
    }
  }
}

interface WeeklyScheduleProps {
  groups: MyChildDetail['groups']
}

function WeeklySchedule({ groups }: WeeklyScheduleProps) {
  const m = useMessages(myChildPageMessages)
  if (groups.length === 0) return <p className="px-5 py-4 text-ink-2">{m.noLessonsScheduledRight}</p>
  return (
    <ul aria-label={m.weeklySchedule}>
      {groups.map((group) => (
        <li key={group.id} className="grid gap-0.5 border-b border-rule px-5 py-3 last:border-b-0">
          <span className="font-semibold">{group.name}</span>
          <span className="text-[0.93rem] text-ink-2">{[group.course, group.academic_term, group.location].filter(Boolean).join(' · ')}</span>
          <span className="tabular text-[0.93rem] text-ink-2">{getScheduleLabel(group.schedule) || m.noSchedule}</span>
          <PaymentTerms payment={group.payment} />
        </li>
      ))}
    </ul>
  )
}
