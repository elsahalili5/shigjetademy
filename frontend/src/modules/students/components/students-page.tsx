import { useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Plus, Search, Upload, Users } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { useNavigate } from '@tanstack/react-router'
import { getStudentName, STUDENT_STATUSES } from '@shigjetademy/shared/students'
import type { ImportStudentsResult } from '@shigjetademy/shared/student-import'
import type { Student, StudentStatus } from '@shigjetademy/shared/students'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { LoadError } from '#/components/LoadError'
import { NoticeBar } from '#/components/NoticeBar'
import type { Notice } from '#/components/NoticeBar'
import { showErrorToast } from '#/lib/error-toast'
import { useSetStudentStatus } from '../hooks/use-set-student-status'
import { useStudentInvitationAction } from '../hooks/use-student-invitation-action'
import { useDebouncedSearch } from '#/lib/use-debounced-search'
import { useStudents } from '../hooks/use-students'
import type { LoadedStudents } from '../hooks/use-students'
import { SkeletonRows } from './skeleton-rows'
import { StudentActions } from './student-actions'
import type { StudentInvitationChange, StudentStatusChange } from './student-actions'
import { StudentDialog } from './student-dialog'
import type { StudentDialogMode } from './student-dialog'
import { StudentImportDialog } from './student-import-dialog'
import { StudentInviteDialog } from './student-invite-dialog'
import type { StudentInviteTarget } from './student-invite-dialog'
import { StudentTable } from './student-table'
import { TableToolbar } from '#/components/TableToolbar'
import { GroupFilterSelect } from '#/components/GroupFilterSelect'
import { useStudentGroupOptions } from '../hooks/use-student-group-options'
import { useMessages, localized } from '#/lib/i18n'
import { studentsPageMessages } from './students-page.messages'

const STATUS_TAB_LABELS = localized({
  en: { ACTIVE: 'Active', ARCHIVED: 'Archived' } satisfies Record<StudentStatus, string>,
  sq: { ACTIVE: 'Aktivë', ARCHIVED: 'Arkivuar' },
})

const countFormatter = new Intl.NumberFormat()

interface StudentsPageProps {
  organizationId: string
  organizationName: string
}

/** The organization's student records: search, active and archived tabs, and adding, editing and archiving */
export function StudentsPage({ organizationId, organizationName }: StudentsPageProps) {
  const m = useMessages(studentsPageMessages)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inviteDialogRef = useRef<HTMLDialogElement>(null)
  const importDialogRef = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const searchId = useId()
  const studentSearch = useDebouncedSearch()
  const [status, setStatus] = useState<StudentStatus>('ACTIVE')
  const [groupId, setGroupId] = useState('')
  const groupOptions = useStudentGroupOptions(organizationId)
  const groups = (groupOptions.data ?? []).map(({ id, name, course_name }) => ({ id, label: `${course_name} · ${name}` }))
  // A group that was archived or removed falls back to all groups
  const pickedGroupId = groups.some((group) => group.id === groupId) ? groupId : ''
  const students = useStudents({ organizationId, search: studentSearch.search, status, groupId: pickedGroupId })
  const setStudentStatus = useSetStudentStatus(organizationId)
  const studentInvitation = useStudentInvitationAction(organizationId)
  const [dialogMode, setDialogMode] = useState<StudentDialogMode>({ kind: 'add', openCount: 0 })
  const [inviteTarget, setInviteTarget] = useState<StudentInviteTarget | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)

  const handleAdd = () => {
    setDialogMode((current) => ({ kind: 'add', openCount: current.kind === 'add' ? current.openCount + 1 : 0 }))
    dialogRef.current?.showModal()
  }

  const handleImport = () => {
    importDialogRef.current?.showModal()
  }

  const handleImported = (result: ImportStudentsResult) => {
    setNotice({ tone: 'success', text: m.importedCount(result.imported_count) })
  }

  const handleEdit = (student: Student) => {
    setDialogMode({ kind: 'edit', student })
    dialogRef.current?.showModal()
  }

  const handleSaved = (saved: Student) => {
    const name = getStudentName(saved)
    if (dialogMode.kind === 'add') {
      // A new student's page is where their guardians get added
      toast.success(m.addedAs({ name, number: saved.student_number }))
      void navigate({ to: '/dashboard/students/$studentId', params: { studentId: saved.id } })
      return
    }
    setNotice({ tone: 'success', text: m.savedName({ name }) })
  }

  const handleSetStatus = ({ student, status: nextStatus }: StudentStatusChange) => {
    const name = getStudentName(student)
    setStudentStatus.mutate(
      { studentId: student.id, status: nextStatus },
      {
        onSuccess: () => setNotice({ tone: 'success', text: nextStatus === 'ARCHIVED' ? m.archivedName({ name }) : m.restoredName({ name }) }),
        onError: showErrorToast,
      },
    )
  }

  const handleInvite = (student: Student) => {
    setInviteTarget((current) => ({ student, openCount: (current?.openCount ?? 0) + 1 }))
    inviteDialogRef.current?.showModal()
  }

  const handleInvited = (invited: Student) => {
    setNotice({ tone: 'success', text: m.sentInvitation({ email: invited.invitation?.email ?? getStudentName(invited) }) })
  }

  const handleChangeInvitation = ({ student, action }: StudentInvitationChange) => {
    const email = student.invitation?.email ?? getStudentName(student)
    studentInvitation.mutate(
      { studentId: student.id, action },
      {
        onSuccess: () => toast.success(action === 'RESEND' ? m.sentNewLink({ email }) : m.withdrew({ email })),
        onError: showErrorToast,
      },
    )
  }

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={Users} title={m.students} subtitle={`${organizationName} · ${m.subtitle}`} />

      <div className="grid min-w-0 gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        {notice ? <NoticeBar notice={notice} onDismiss={() => setNotice(null)} /> : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label={m.studentStatus} className="flex gap-1.5 rounded-full bg-mist p-1">
            {STUDENT_STATUSES.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={tab === status}
                className="inline-flex min-h-10 items-center gap-2 rounded-full px-4 font-semibold text-ink-2 transition-colors duration-150 hover:text-ink aria-selected:bg-white aria-selected:text-ink aria-selected:shadow-card"
                onClick={() => setStatus(tab)}
              >
                {STATUS_TAB_LABELS[tab]}{' '}
                <span className="tabular text-[0.9rem] text-ink-3">{students.data ? countFormatter.format(students.data.counts[tab]) : null}</span>
              </button>
            ))}
          </div>
        </div>

        <TableToolbar
          addLabel={m.addStudentButton}
          onAdd={handleAdd}
          actions={
            <button type="button" className="button button--ghost min-h-10 px-3.5 text-[0.95rem]" onClick={handleImport}>
              <Upload size={16} strokeWidth={2.2} aria-hidden="true" />
              {m.import}
            </button>
          }
          search={
            <div className="flex min-w-0 items-center gap-2 max-[560px]:flex-wrap">
              <div className="relative w-[min(100%,340px)]">
                  <label htmlFor={searchId} className="visually-hidden">
                    {m.searchStudents}
                  </label>
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3" size={17} strokeWidth={2} aria-hidden="true" />
                  <input
                    id={searchId}
                    type="search"
                    placeholder={m.nameOrStudentNumber}
                    className="min-h-11 w-full rounded-full border border-rule-strong bg-white pr-4 pl-10 text-base transition-[border-color,box-shadow] duration-150 placeholder:text-ink-3 hover:border-ink-3 focus:border-green-deep focus:shadow-[0_0_0_3px_var(--green-wash)] focus:outline-none"
                    value={studentSearch.text}
                    onChange={(event) => studentSearch.change(event.target.value)}
                  />
                </div>
              <GroupFilterSelect groups={groups} value={pickedGroupId} onChange={setGroupId} />
            </div>
          }
        />
        <section className="rounded-card border border-rule" role="tabpanel" aria-label={STATUS_TAB_LABELS[status]}>
          <StudentList
            status={students.status}
            data={students.data}
            listStatus={status}
            hasSearch={!!studentSearch.search || !!pickedGroupId}
            hasNextPage={students.hasNextPage}
            isLoadingMore={students.isFetchingNextPage}
            onRetry={() => void students.refetch()}
            onLoadMore={() => void students.fetchNextPage()}
            onAdd={handleAdd}
            onEdit={handleEdit}
            onSetStatus={handleSetStatus}
            isChangingInvitation={studentInvitation.isPending}
            onInvite={handleInvite}
            onChangeInvitation={handleChangeInvitation}
          />
        </section>
      </div>

      <StudentDialog dialogRef={dialogRef} organizationId={organizationId} mode={dialogMode} onSaved={handleSaved} />
      <StudentInviteDialog dialogRef={inviteDialogRef} organizationId={organizationId} target={inviteTarget} onInvited={handleInvited} />
      <StudentImportDialog dialogRef={importDialogRef} organizationId={organizationId} onImported={handleImported} />
    </div>
  )
}

interface StudentListProps {
  status: 'pending' | 'error' | 'success'
  data?: LoadedStudents
  listStatus: StudentStatus
  hasSearch: boolean
  hasNextPage: boolean
  isLoadingMore: boolean
  onRetry: () => void
  onLoadMore: () => void
  onAdd: () => void
  onEdit: (student: Student) => void
  onSetStatus: (change: StudentStatusChange) => void
  isChangingInvitation: boolean
  onInvite: (student: Student) => void
  onChangeInvitation: (change: StudentInvitationChange) => void
}

function StudentList({
  status,
  data,
  listStatus,
  hasSearch,
  hasNextPage,
  isLoadingMore,
  onRetry,
  onLoadMore,
  onAdd,
  onEdit,
  onSetStatus,
  isChangingInvitation,
  onInvite,
  onChangeInvitation,
}: StudentListProps) {
  const m = useMessages(studentsPageMessages)
  if (status === 'error') return <LoadError what="students" onRetry={onRetry} />
  if (!data) return <SkeletonRows />
  if (data.students.length === 0) return <EmptyStudents listStatus={listStatus} hasSearch={hasSearch} onAdd={onAdd} />

  return (
    <div className="grid min-w-0 justify-items-center gap-4 pb-4">
      <StudentTable students={data.students} renderActions={(student) => (
            <StudentActions
              student={student}
              isChangingInvitation={isChangingInvitation}
              onEdit={onEdit}
              onSetStatus={onSetStatus}
              onInvite={onInvite}
              onChangeInvitation={onChangeInvitation}
            />
          )} />
      {hasNextPage ? (
        <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={onLoadMore} disabled={isLoadingMore}>
          {isLoadingMore ? m.loading : m.loadMore}
        </button>
      ) : null}
    </div>
  )
}

interface EmptyStudentsProps {
  listStatus: StudentStatus
  hasSearch: boolean
  onAdd: () => void
}

function EmptyStudents({ listStatus, hasSearch, onAdd }: EmptyStudentsProps) {
  const m = useMessages(studentsPageMessages)
  if (hasSearch) {
    return <EmptyMessage title={m.noStudentsMatch} text={m.tryAnotherNameOr} />
  }
  switch (listStatus) {
    case 'ACTIVE':
      return (
        <EmptyMessage title={m.noStudentsYet} text={m.addYourFirstStudent}>
          <button type="button" className="button button--primary min-h-11 px-4 text-base" onClick={onAdd}>
            <Plus size={17} strokeWidth={2.2} aria-hidden="true" />
            {m.addStudent}
          </button>
        </EmptyMessage>
      )
    case 'ARCHIVED':
      return <EmptyMessage title={m.noArchivedStudents} text={m.studentsYouArchiveShow} />
    default: {
      const unknown: never = listStatus
      throw new Error(`Unknown student status: ${String(unknown)}`)
    }
  }
}

interface EmptyMessageProps {
  title: string
  text: string
  children?: ReactNode
}

function EmptyMessage({ title, text, children }: EmptyMessageProps) {
  return (
    <div className="grid justify-items-center gap-2 px-5 py-12 text-center">
      <Users className="text-ink-3" size={24} strokeWidth={1.7} aria-hidden="true" />
      <p className="font-semibold">{title}</p>
      <p className="text-ink-2">{text}</p>
      {children}
    </div>
  )
}
