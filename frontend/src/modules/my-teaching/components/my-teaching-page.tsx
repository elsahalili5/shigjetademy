import { useState } from 'react'
import { Clock, GraduationCap, Users } from 'lucide-react'
import { getStudentName } from '@shigjetademy/shared/students'
import type { MyTeaching, MyTeachingCover, MyTeachingCoverGroup, MyTeachingGroup } from '@shigjetademy/shared/lecturers'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { Detail, HomeSkeleton, PeriodDetail } from '#/components/HomeDetails'
import { LoadError } from '#/components/LoadError'
import { CalendarFeedButton } from '#/modules/calendar-feed/components/calendar-feed-button'
import { RescheduledLessons } from '#/components/RescheduledLessons'
import { SectionCard } from '#/components/SectionCard'
import { StatusTabs } from '#/components/StatusTabs'
import { useFormatDay } from '#/lib/use-format-date'
import { initials } from '#/lib/initials'
import { getScheduleEntryKey, getScheduleEntryLabel, getScheduleLabel } from '#/modules/groups/utils/schedule-label'
import { EMPLOYMENT_TYPE_LABELS } from '#/modules/lecturers/utils/employment-type-labels'
import { useMyTeaching } from '../hooks/use-my-teaching'
import { WelcomeBanner } from './welcome-banner'
import { YourTeaching } from './your-teaching'
import { useMessages, localized } from '#/lib/i18n'
import { myTeachingPageMessages } from './my-teaching-page.messages'

interface MyTeachingPageProps {
  organizationId: string
  organizationName: string
  firstName: string
  /** The organization's time zone, for the greeting and today */
  timeZone: string
}

const COVER_STATUS_LABELS = localized({
  en: { CURRENT: 'Now', UPCOMING: 'Upcoming' } satisfies Record<MyTeachingCover['status'], string>,
  sq: { CURRENT: 'Tani', UPCOMING: 'Në vijim' },
})

/** A lecturer's home: the greeting, then one tab at a time: an overview of who they are, the school year and their groups; their teaching report; and cover and moved lessons */
export function MyTeachingPage({ organizationId, organizationName, firstName, timeZone }: MyTeachingPageProps) {
  const m = useMessages(myTeachingPageMessages)
  const myTeaching = useMyTeaching(organizationId)

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={GraduationCap} title={m.myTeaching} subtitle={organizationName}>
        <CalendarFeedButton organizationId={organizationId} />
      </DashboardPageHeader>
      {/* Spans the panel's full width, inside the page's side padding */}
      <div className="px-[clamp(20px,3.4vw,44px)] pb-6">
        <WelcomeBanner firstName={firstName} organizationName={organizationName} timeZone={timeZone} myTeaching={myTeaching.data} />
      </div>
      <div className="max-w-[1040px] px-[clamp(20px,3.4vw,44px)] pb-10">
        <MyTeachingContent organizationId={organizationId} status={myTeaching.status} data={myTeaching.data} onRetry={() => void myTeaching.refetch()} />
      </div>
    </div>
  )
}

interface MyTeachingContentProps {
  organizationId: string
  status: 'pending' | 'error' | 'success'
  data?: MyTeaching
  onRetry: () => void
}

const TEACHING_TABS = ['OVERVIEW', 'TEACHING', 'COVER'] as const

type TeachingTab = (typeof TEACHING_TABS)[number]

const TEACHING_TAB_LABELS = localized({
  en: { OVERVIEW: 'Overview', TEACHING: 'Your teaching', COVER: 'Cover & moved lessons' } satisfies Record<TeachingTab, string>,
  sq: { OVERVIEW: 'Përmbledhje', TEACHING: 'Mësimdhënia juaj', COVER: 'Zëvendësimet & orët e zhvendosura' },
})

function MyTeachingContent({ organizationId, status, data, onRetry }: MyTeachingContentProps) {
  const m = useMessages(myTeachingPageMessages)
  const [tab, setTab] = useState<TeachingTab>('OVERVIEW')
  if (status === 'error') return <LoadError what={m.teachingDetails} onRetry={onRetry} />
  if (!data) return <HomeSkeleton />
  // Without a lecturer record there is nothing to report or cover yet
  if (!data.lecturer) return <OverviewTab data={data} />

  return (
    <div className="grid gap-5">
      <div className="max-w-full overflow-x-auto">
        <StatusTabs label={m.myTeaching} statuses={TEACHING_TABS} labels={TEACHING_TAB_LABELS} current={tab} onChange={setTab} />
      </div>
      <div role="tabpanel" aria-label={TEACHING_TAB_LABELS[tab]} className="min-w-0">
        <TeachingTabPanel tab={tab} data={data} organizationId={organizationId} />
      </div>
    </div>
  )
}

interface TeachingTabPanelProps {
  tab: TeachingTab
  data: MyTeaching
  organizationId: string
}

function TeachingTabPanel({ tab, data, organizationId }: TeachingTabPanelProps) {
  const m = useMessages(myTeachingPageMessages)
  switch (tab) {
    case 'OVERVIEW':
      return <OverviewTab data={data} />
    case 'TEACHING':
      return <YourTeaching organizationId={organizationId} />
    case 'COVER':
      return (
        <div className="grid gap-5">
          <SectionCard title={m.cover}>
            <TeachingCover cover={data.cover} />
          </SectionCard>
          <SectionCard title={m.rescheduledLessons}>
            <RescheduledLessons lessons={data.rescheduled_lessons} />
          </SectionCard>
        </div>
      )
    default: {
      const unhandled: never = tab
      return unhandled
    }
  }
}

interface OverviewTabProps {
  data: MyTeaching
}

/** Who they are and the school year side by side, then their groups */
function OverviewTab({ data }: OverviewTabProps) {
  const m = useMessages(myTeachingPageMessages)
  return (
    <div className="grid gap-5">
      <div className="grid items-start gap-5 md:grid-cols-2">
        <SectionCard title={m.yourDetails}>
          <LecturerDetails lecturer={data.lecturer} />
        </SectionCard>
        <SectionCard title={m.thisSchoolYear}>
          <dl className="grid gap-4 px-5 py-4">
            <PeriodDetail term={m.schoolYear} period={data.academic_year} emptyText={m.noSchoolYearSet} />
            <PeriodDetail term={m.term} period={data.term} emptyText={m.noTermRightNow} />
          </dl>
        </SectionCard>
      </div>
      {data.lecturer ? (
        <SectionCard title={m.yourGroups}>
          <TeachingGroups groups={data.groups} />
        </SectionCard>
      ) : null}
    </div>
  )
}

/** "Mathematics · 2026–27 · Main campus" */
const getGroupDetails = (group: MyTeachingCoverGroup) => [group.course, group.academic_year, group.location].filter(Boolean).join(' · ')

interface TeachingGroupsProps {
  groups: MyTeachingGroup[]
}

/** The first names shown on a group card; the rest are counted */
const SHOWN_STUDENTS = 6

function TeachingGroups({ groups }: TeachingGroupsProps) {
  const m = useMessages(myTeachingPageMessages)
  if (groups.length === 0) return <p className="px-5 py-4 text-ink-2">{m.noGroupsYet}</p>
  return (
    <ul>
      {groups.map((group) => (
        <li key={group.id} className="grid gap-x-8 gap-y-3 border-b border-rule px-5 py-4 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="grid content-start gap-2.5">
            <div className="grid gap-0.5">
              <span className="text-[1.08rem] font-semibold">{group.name}</span>
              <span className="text-[0.93rem] text-ink-2">{getGroupDetails(group)}</span>
            </div>
            <ScheduleChips schedule={group.schedule} />
          </div>
          <GroupStudents students={group.students} />
        </li>
      ))}
    </ul>
  )
}

interface ScheduleChipsProps {
  schedule: MyTeachingGroup['schedule']
}

/** Each weekly slot as a small chip, like "Mon 17:00–18:30" */
function ScheduleChips({ schedule }: ScheduleChipsProps) {
  const m = useMessages(myTeachingPageMessages)
  if (schedule.length === 0) return <span className="text-[0.93rem] text-ink-3">{m.noSchedule}</span>
  return (
    <span className="flex flex-wrap gap-1.5">
      {schedule.map((entry) => (
        <span key={getScheduleEntryKey(entry)} className="inline-flex items-center gap-1.5 rounded-full bg-mist px-2.5 py-1 text-[0.88rem] font-semibold text-ink tabular-nums">
          <Clock size={13} strokeWidth={2} className="text-green-deep" aria-hidden="true" />
          {getScheduleEntryLabel(entry)}
        </span>
      ))}
    </span>
  )
}

interface GroupStudentsProps {
  students: MyTeachingGroup['students']
}

/** How many students, with the first few by name */
function GroupStudents({ students }: GroupStudentsProps) {
  const m = useMessages(myTeachingPageMessages)
  if (students.length === 0) return <span className="text-[0.93rem] text-ink-3">{m.noStudentsYet}</span>
  const more = students.length - SHOWN_STUDENTS
  return (
    <span className="grid content-start gap-1 text-[0.93rem]">
      <span className="flex items-center gap-1.5 font-semibold text-ink">
        <Users size={15} strokeWidth={1.9} className="text-green-deep" aria-hidden="true" />
        {m.studentCount(students.length)}
      </span>
      <span className="text-ink-2">
        {students.slice(0, SHOWN_STUDENTS).map(getStudentName).join(', ')}
        {more > 0 ? m.andMore({ more }) : null}
      </span>
    </span>
  )
}

interface TeachingCoverProps {
  cover: MyTeachingCover[]
}

function TeachingCover({ cover }: TeachingCoverProps) {
  const m = useMessages(myTeachingPageMessages)
  const formatDay = useFormatDay()
  if (cover.length === 0) return <p className="px-5 py-4 text-ink-2">{m.noCoverComingUp}</p>
  return (
    <ul className="grid">
      {cover.map((item) => (
        <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 border-b border-rule px-5 py-3 last:border-b-0">
          <span className="grid gap-0.5">
            <span className="font-semibold">{item.group.name}</span>
            <span className="text-[0.93rem] text-ink-2">{getGroupDetails(item.group)}</span>
            {item.group.schedule.length > 0 ? <span className="tabular text-[0.93rem] text-ink-2">{getScheduleLabel(item.group.schedule)}</span> : null}
          </span>
          <span className="tabular text-[0.93rem] text-ink-2">
            {COVER_STATUS_LABELS[item.status]} · {item.start_date === item.end_date ? formatDay(item.start_date) : `${formatDay(item.start_date)} – ${formatDay(item.end_date)}`}
          </span>
        </li>
      ))}
    </ul>
  )
}

interface LecturerDetailsProps {
  lecturer: MyTeaching['lecturer']
}

function LecturerDetails({ lecturer }: LecturerDetailsProps) {
  const m = useMessages(myTeachingPageMessages)
  if (!lecturer) return <p className="px-5 py-4 text-ink-2">{m.yourSchoolHasnT}</p>
  const name = `${lecturer.first_name} ${lecturer.last_name}`
  return (
    <div className="grid gap-4 px-5 py-4">
      <div className="flex items-center gap-3">
        <span className="grid size-12 flex-none place-items-center rounded-full bg-green-wash text-[1.05rem] font-semibold text-green-deep" aria-hidden="true">
          {initials(name)}
        </span>
        <span className="grid min-w-0 leading-tight">
          <span className="font-semibold">{name}</span>
          <span className="text-[0.93rem] text-ink-2">
            <span>{EMPLOYMENT_TYPE_LABELS[lecturer.employment_type]}</span>
            {lecturer.department ? (
              <>
                {' · '}
                <span>{lecturer.department}</span>
              </>
            ) : null}
          </span>
        </span>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        <Detail term={m.subjects}>
          {lecturer.subjects.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5">
              {lecturer.subjects.map((subject) => (
                <li key={subject} className="inline-flex items-center rounded-full bg-green-wash px-2.5 py-0.5 text-[0.93rem] text-green-deep">
                  {subject}
                </li>
              ))}
            </ul>
          ) : (
            <NotSet />
          )}
        </Detail>
        {lecturer.department ? null : (
          <Detail term={m.department}>
            <NotSet />
          </Detail>
        )}
        <Detail term={m.locations}>{lecturer.locations.length > 0 ? lecturer.locations.join(', ') : <NotSet />}</Detail>
      </dl>
    </div>
  )
}

function NotSet() {
  const m = useMessages(myTeachingPageMessages)
  return <span className="font-normal text-ink-2">{m.notSetYet}</span>
}
