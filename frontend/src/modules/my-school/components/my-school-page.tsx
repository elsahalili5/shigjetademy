import { School } from 'lucide-react'
import type { MySchool, MySchoolGroup } from '@shigjetademy/shared/students'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { Detail, HomeSkeleton, SchoolYearCard } from '#/components/HomeDetails'
import { LoadError } from '#/components/LoadError'
import { PaymentTerms } from '#/components/PaymentTerms'
import { RescheduledLessons } from '#/components/RescheduledLessons'
import { SectionCard } from '#/components/SectionCard'
import { StudentDocumentsSection } from '#/modules/student-documents/components/student-documents-section'
import { getScheduleLabel } from '#/modules/groups/utils/schedule-label'
import { useMySchool } from '../hooks/use-my-school'
import { StudentWelcomeBanner } from './student-welcome-banner'
import { useMessages } from '#/lib/i18n'
import { mySchoolPageMessages } from './my-school-page.messages'

interface MySchoolPageProps {
  organizationId: string
  organizationName: string
  firstName: string
  timeZone: string
}

/** A student's home: their school, their own record, their groups, their moved lessons and the current school year and term, read-only */
export function MySchoolPage({ organizationId, organizationName, firstName, timeZone }: MySchoolPageProps) {
  const m = useMessages(mySchoolPageMessages)
  const mySchool = useMySchool(organizationId)

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={School} title={m.mySchool} subtitle={organizationName} />
      {/* Spans the panel's full width, inside the page's side padding */}
      <div className="px-[clamp(20px,3.4vw,44px)] pb-5">
        <StudentWelcomeBanner firstName={firstName} organizationName={organizationName} timeZone={timeZone} />
      </div>
      <div className="grid max-w-[880px] gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        <MySchoolContent organizationId={organizationId} status={mySchool.status} data={mySchool.data} onRetry={() => void mySchool.refetch()} />
      </div>
    </div>
  )
}

const OWN_DOCUMENTS = { kind: 'OWN' } as const

interface MySchoolContentProps {
  organizationId: string
  status: 'pending' | 'error' | 'success'
  data?: MySchool
  onRetry: () => void
}

function MySchoolContent({ organizationId, status, data, onRetry }: MySchoolContentProps) {
  const m = useMessages(mySchoolPageMessages)
  if (status === 'error') return <LoadError what={m.schoolDetails} onRetry={onRetry} />
  if (!data) return <HomeSkeleton />

  return (
    <>
      <SectionCard title={m.yourRecord}>
        {data.student ? (
          <dl className="grid grid-cols-2 gap-4 px-5 py-4 max-[560px]:grid-cols-1">
            <Detail term={m.nameTerm}>
              {data.student.first_name} {data.student.last_name}
            </Detail>
            <Detail term={m.studentNumber}>
              <span className="tabular">{data.student.student_number}</span>
            </Detail>
          </dl>
        ) : (
          <p className="px-5 py-4 text-ink-2">{m.yourSchoolHasnT}</p>
        )}
      </SectionCard>
      {data.student ? (
        <>
          <SectionCard title={m.yourGroups}>
            <SchoolGroups groups={data.groups} />
          </SectionCard>
          <SectionCard title={m.rescheduledLessons}>
            <RescheduledLessons lessons={data.rescheduled_lessons} />
          </SectionCard>
          <StudentDocumentsSection organizationId={organizationId} scope={OWN_DOCUMENTS} forWhom="you" />
        </>
      ) : null}
      <SchoolYearCard academicYear={data.academic_year} term={data.term} />
    </>
  )
}

/** "Mathematics · 2026–27 · Autumn term · Main campus" */
const getGroupDetails = (group: MySchoolGroup) => [group.course, group.academic_year, group.academic_term, group.location].filter(Boolean).join(' · ')

interface SchoolGroupsProps {
  groups: MySchoolGroup[]
}

function SchoolGroups({ groups }: SchoolGroupsProps) {
  const m = useMessages(mySchoolPageMessages)
  if (groups.length === 0) return <p className="px-5 py-4 text-ink-2">{m.youArenTIn}</p>
  return (
    <ul className="grid">
      {groups.map((group) => (
        <li key={group.id} className="grid gap-0.5 border-b border-rule px-5 py-3 last:border-b-0">
          <span className="font-semibold">{group.name}</span>
          <span className="text-[0.93rem] text-ink-2">{getGroupDetails(group)}</span>
          <span className="tabular text-[0.93rem] text-ink-2">{getScheduleLabel(group.schedule) || m.noSchedule}</span>
          <PaymentTerms payment={group.payment} />
        </li>
      ))}
    </ul>
  )
}
