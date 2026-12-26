import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { Plus, UsersRound } from 'lucide-react'
import { GROUP_STATUSES } from '@shigjetademy/shared/groups'
import type { Group, GroupStatus } from '@shigjetademy/shared/groups'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { NoticeBar } from '#/components/NoticeBar'
import type { Notice } from '#/components/NoticeBar'
import { SkeletonRows } from '#/components/SkeletonRows'
import { StatusTabs } from '#/components/StatusTabs'
import { showErrorToast } from '#/lib/error-toast'
import { useAcademicYears } from '#/modules/academic-periods/hooks/use-academic-years'
import { useCourseOptions } from '#/modules/courses/hooks/use-course-options'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { isCoursesManager } from '#/modules/courses/utils/permissions'
import { useRooms } from '#/modules/locations/hooks/use-rooms'
import { useGroupLecturerOptions } from '../hooks/use-group-lecturer-options'
import { useGroups } from '../hooks/use-groups'
import type { LoadedGroups } from '../hooks/use-groups'
import { useSetGroupStatus } from '../hooks/use-set-group-status'
import { getGroupSetup } from '../utils/group-setup'
import type { GroupSetup } from '../utils/group-setup'
import { GroupActions } from './group-actions'
import type { GroupStatusChange } from './group-actions'
import { GroupDialog } from './group-dialog'
import type { GroupDialogMode, GroupFormOptions } from './group-dialog'
import { GroupFilters } from './group-filters'
import type { GroupListFilters } from './group-filters'
import { GroupLecturersDialog } from './group-lecturers-dialog'
import type { GroupLecturersDialogMode } from './group-lecturers-dialog'
import { GroupTable } from './group-table'
import { TableAddButton } from '#/components/TableToolbar'
import { localized, useMessages } from '#/lib/i18n'
import { groupsPageMessages } from './groups-page.messages'

const STATUS_TAB_LABELS = localized({
  en: { ACTIVE: 'Active', ARCHIVED: 'Archived' } satisfies Record<GroupStatus, string>,
  sq: { ACTIVE: 'Aktive', ARCHIVED: 'Arkivuar' },
})

const NO_FILTERS: GroupListFilters = { courseId: '', yearId: '' }

interface GroupsPageProps {
  organizationId: string
  organizationName: string
  /** The organization's time zone, for what counts as today */
  timeZone: string
}

/** The organization's groups: filters, active and archived tabs, and adding, editing and archiving, once it has a school year and a course; read-only for timetable admins */
export function GroupsPage({ organizationId, organizationName, timeZone }: GroupsPageProps) {
  const m = useMessages(groupsPageMessages)
  const membership = useActiveMembership()
  const canManage = isCoursesManager(membership)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const lecturersDialogRef = useRef<HTMLDialogElement>(null)
  const [status, setStatus] = useState<GroupStatus>('ACTIVE')
  const [listFilters, setListFilters] = useState<GroupListFilters>(NO_FILTERS)
  const groups = useGroups({ organizationId, status, ...listFilters })
  const courses = useCourseOptions(organizationId)
  const years = useAcademicYears(organizationId)
  const rooms = useRooms(organizationId)
  const lecturers = useGroupLecturerOptions({ organizationId, isEnabled: canManage })
  const setGroupStatus = useSetGroupStatus(organizationId)
  const [dialogMode, setDialogMode] = useState<GroupDialogMode>({ kind: 'add', openCount: 0 })
  const [lecturersDialogMode, setLecturersDialogMode] = useState<GroupLecturersDialogMode>({ group: null, openCount: 0 })
  const [notice, setNotice] = useState<Notice | null>(null)

  const formOptions: GroupFormOptions = { courses: courses.data ?? [], years: years.data ?? [], rooms: rooms.data ?? [], lecturers: lecturers.data ?? [] }
  const setup = getGroupSetup({ years: years.data, courses: courses.data })
  const isListFailed = groups.status === 'error' || courses.status === 'error' || years.status === 'error' || lecturers.status === 'error'

  const handleAdd = () => {
    setDialogMode((current) => ({ kind: 'add', openCount: current.openCount + 1 }))
    dialogRef.current?.showModal()
  }

  const handleEdit = (group: Group) => {
    setDialogMode((current) => ({ kind: 'edit', group, openCount: current.openCount + 1 }))
    dialogRef.current?.showModal()
  }

  const handleOpenLecturers = (group: Group) => {
    setLecturersDialogMode((current) => ({ group, openCount: current.openCount + 1 }))
    lecturersDialogRef.current?.showModal()
  }

  const handleSaved = (saved: Group) => {
    setNotice({ tone: 'success', text: dialogMode.kind === 'add' ? m.addedName({ name: saved.name }) : m.savedName({ name: saved.name }) })
  }

  const handleSetStatus = ({ group, status: nextStatus }: GroupStatusChange) => {
    setGroupStatus.mutate(
      { groupId: group.id, status: nextStatus },
      {
        onSuccess: () => setNotice({ tone: 'success', text: nextStatus === 'ARCHIVED' ? m.archivedName({ name: group.name }) : m.restoredName({ name: group.name }) }),
        onError: showErrorToast,
      },
    )
  }

  const handleRetry = () => {
    void groups.refetch()
    void courses.refetch()
    void years.refetch()
    void lecturers.refetch()
  }

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={UsersRound} title={m.groups} subtitle={`${organizationName} · ${m.subtitle}`} />

      <div className="grid min-w-0 gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        {notice ? <NoticeBar notice={notice} onDismiss={() => setNotice(null)} /> : null}

        <StatusTabs label={m.groupStatus} statuses={GROUP_STATUSES} labels={STATUS_TAB_LABELS} counts={groups.data?.counts} current={status} onChange={setStatus} />

        <GroupFilters filters={listFilters} courses={formOptions.courses} years={formOptions.years} onChange={setListFilters} />

        {canManage && setup === 'READY' ? <TableAddButton label={m.addGroup} onClick={handleAdd} /> : null}
        <section className="rounded-card border border-rule" role="tabpanel" aria-label={STATUS_TAB_LABELS[status]}>
          <GroupList
            isFailed={isListFailed}
            data={groups.data}
            setup={setup}
            listStatus={status}
            isFiltered={Object.values(listFilters).some(Boolean)}
            hasNextPage={groups.hasNextPage}
            isLoadingMore={groups.isFetchingNextPage}
            onRetry={handleRetry}
            onLoadMore={() => void groups.fetchNextPage()}
            onAdd={canManage ? handleAdd : undefined}
            renderActions={canManage ? (group) => <GroupActions group={group} onEdit={handleEdit} onOpenLecturers={handleOpenLecturers} onSetStatus={handleSetStatus} /> : undefined}
          />
        </section>
      </div>

      {canManage ? (
        <>
          <GroupDialog dialogRef={dialogRef} organizationId={organizationId} mode={dialogMode} options={formOptions} timeZone={timeZone} onSaved={handleSaved} />
          <GroupLecturersDialog dialogRef={lecturersDialogRef} organizationId={organizationId} mode={lecturersDialogMode} lecturers={formOptions.lecturers} timeZone={timeZone} />
        </>
      ) : null}
    </div>
  )
}

interface GroupListProps {
  isFailed: boolean
  data?: LoadedGroups
  setup: GroupSetup
  listStatus: GroupStatus
  isFiltered: boolean
  hasNextPage: boolean
  isLoadingMore: boolean
  onRetry: () => void
  onLoadMore: () => void
  /** Left out for a reader, who adds nothing */
  onAdd?: () => void
  /** Left out for a reader, whose table has no actions */
  renderActions?: (group: Group) => ReactNode
}

function GroupList({ isFailed, data, setup, listStatus, isFiltered, hasNextPage, isLoadingMore, onRetry, onLoadMore, onAdd, renderActions }: GroupListProps) {
  const m = useMessages(groupsPageMessages)
  if (isFailed) return <LoadError what="groups" onRetry={onRetry} />
  if (!data || setup === 'LOADING') return <SkeletonRows />
  if (data.groups.length === 0) return <EmptyGroups setup={setup} listStatus={listStatus} isFiltered={isFiltered} onAdd={onAdd} />

  return (
    <div className="grid min-w-0 justify-items-center gap-4 pb-4">
      <GroupTable groups={data.groups} renderActions={renderActions} />
      {hasNextPage ? (
        <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={onLoadMore} disabled={isLoadingMore}>
          {isLoadingMore ? m.loading : m.loadMore}
        </button>
      ) : null}
    </div>
  )
}

interface EmptyGroupsProps {
  setup: Exclude<GroupSetup, 'LOADING'>
  listStatus: GroupStatus
  isFiltered: boolean
  onAdd?: () => void
}

function EmptyGroups({ setup, listStatus, isFiltered, onAdd }: EmptyGroupsProps) {
  const m = useMessages(groupsPageMessages)
  if (isFiltered) {
    return <EmptyMessage icon={UsersRound} title={m.noGroupsMatch} text={m.tryAnotherCourseOr} />
  }
  if (listStatus === 'ARCHIVED') {
    return <EmptyMessage icon={UsersRound} title={m.noArchivedGroups} text={m.groupsYouArchiveShow} />
  }
  switch (setup) {
    case 'NEEDS_YEAR':
      if (!onAdd) return <EmptyMessage icon={UsersRound} title={m.noGroupsYet} text={m.groupsShowHereOnce} />
      return (
        <EmptyMessage icon={UsersRound} title={m.addASchoolYear} text={m.everyGroupRunsIn}>
          <Link className="button button--primary min-h-11 px-4 text-base" to="/dashboard/academic-periods">
            {m.goToAcademicPeriods}
          </Link>
        </EmptyMessage>
      )
    case 'NEEDS_COURSE':
      if (!onAdd) return <EmptyMessage icon={UsersRound} title={m.noGroupsYet} text={m.groupsShowHereOnce} />
      return (
        <EmptyMessage icon={UsersRound} title={m.addACourseFirst} text={m.everyGroupBelongsTo}>
          <Link className="button button--primary min-h-11 px-4 text-base" to="/dashboard/courses">
            {m.goToCourses}
          </Link>
        </EmptyMessage>
      )
    case 'READY':
      if (!onAdd) return <EmptyMessage icon={UsersRound} title={m.noGroupsYet} text={m.groupsShowHereOnce} />
      return (
        <EmptyMessage icon={UsersRound} title={m.noGroupsYet} text={m.addYourFirstGroup}>
          <button type="button" className="button button--primary min-h-11 px-4 text-base" onClick={onAdd}>
            <Plus size={17} strokeWidth={2.2} aria-hidden="true" />
            {m.addGroup}
          </button>
        </EmptyMessage>
      )
    default: {
      const unknown: never = setup
      throw new Error(`Unknown group setup: ${String(unknown)}`)
    }
  }
}
