import { useId } from 'react'
import { hasOrganizationPermission } from '@shigjetademy/shared/auth'
import { Award, Download } from 'lucide-react'
import type { GradeGroup, StaffCertificate } from '@shigjetademy/shared/grades'
import { isApiError } from '#/api/client'
import { FormAlert } from '#/components/FormAlert'
import { useFormatDate } from '#/lib/use-format-date'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { FormSuccess } from '#/modules/auth/components/form-success'
import { useIssueCertificate } from '../hooks/use-issue-certificate'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import type { DashboardPageHeaderBackTo } from '#/components/DashboardPageHeader'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useCertificate } from '../hooks/use-certificate'
import { useStudentReport } from '../hooks/use-student-report'
import { isNotFoundError } from '../utils/not-found'
import { CourseCertificate } from './course-certificate'
import { useMessages } from '#/lib/i18n'
import { certificatePageMessages } from './certificate-page.messages'

interface CertificatePageProps {
  organizationId: string
  studentId: string
  /** The group in the address; the student's first group when it is missing or not one of theirs */
  groupId: string | null
  onPickGroup: (groupId: string) => void
  backTo: DashboardPageHeaderBackTo
}

/** A student's certificate of completion for one of their groups, with the group to pick and a button that saves it as a PDF through the print dialog */
export function CertificatePage({ organizationId, studentId, groupId, onPickGroup, backTo }: CertificatePageProps) {
  const m = useMessages(certificatePageMessages)
  const report = useStudentReport({ organizationId, studentId, termId: null })
  const groups = report.data?.groups.map((entry) => entry.group) ?? []
  const pickedId = groups.some((group) => group.id === groupId) ? groupId : (groups[0]?.id ?? null)
  const certificate = useCertificate({ organizationId, studentId, groupId: pickedId })
  const subtitle = report.data ? `${report.data.student.first_name} ${report.data.student.last_name}` : m.certificateOfCompletion

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto print:h-auto print:overflow-visible">
      <div className="print:hidden">
        <DashboardPageHeader icon={Award} title={m.certificate} subtitle={subtitle} backTo={backTo}>
          {certificate.data ? (
            <>
              <GroupPicker groups={groups} groupId={pickedId} onPick={onPickGroup} />
              <button type="button" className="button button--primary min-h-11 px-4 text-base" onClick={() => window.print()}>
                <Download size={17} strokeWidth={2} aria-hidden="true" />
                {m.downloadPdf}
              </button>
            </>
          ) : null}
        </DashboardPageHeader>
        {certificate.data && pickedId ? <IssueCertificate key={pickedId} organizationId={organizationId} studentId={studentId} groupId={pickedId} certificate={certificate.data} /> : null}
        {certificate.data ? <p className="px-[clamp(20px,3.4vw,44px)] pb-4 text-[0.93rem] text-ink-2">{m.inThePrintWindow}</p> : null}
      </div>
      <div className="px-[clamp(20px,3.4vw,44px)] pb-10 print:p-0">
        <CertificateContent report={report} certificate={certificate} hasGroups={groups.length > 0} />
      </div>
    </div>
  )
}

interface CertificateContentProps {
  report: ReturnType<typeof useStudentReport>
  certificate: ReturnType<typeof useCertificate>
  hasGroups: boolean
}

function CertificateContent({ report, certificate, hasGroups }: CertificateContentProps) {
  const m = useMessages(certificatePageMessages)
  if (report.status === 'error' && isNotFoundError(report.error)) return <EmptyMessage icon={Award} title={m.studentNotFound} text={m.theyArenTIn} />
  if (report.status === 'error') return <LoadError what="certificate" onRetry={() => void report.refetch()} />
  if (report.data && !hasGroups) return <EmptyMessage icon={Award} title={m.noCourseToCertify} text={m.aCertificateIsFor} />
  if (certificate.status === 'error') return <LoadError what="certificate" onRetry={() => void certificate.refetch()} />
  if (!certificate.data) return <SkeletonRows />
  return (
    <div className="rounded-card border border-rule shadow-card print:rounded-none print:border-0 print:shadow-none">
      <CourseCertificate certificate={certificate.data} />
    </div>
  )
}

interface GroupPickerProps {
  groups: GradeGroup[]
  groupId: string | null
  onPick: (groupId: string) => void
}

function GroupPicker({ groups, groupId, onPick }: GroupPickerProps) {
  const m = useMessages(certificatePageMessages)
  const id = useId()
  if (groups.length < 2) return null
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-[0.95rem] font-semibold">
      {m.course}
      <select id={id} className="min-h-11 rounded-[10px] border border-rule-strong bg-white px-3 font-normal" value={groupId ?? ''} onChange={(event) => onPick(event.target.value)}>
        {groups.map((group) => (
          <option key={group.id} value={group.id}>
            {group.course_name} · {group.name}
          </option>
        ))}
      </select>
    </label>
  )
}

interface IssueCertificateProps {
  organizationId: string
  studentId: string
  groupId: string
  certificate: StaffCertificate
}

/** Whether the student has it yet, and the button that issues it to them, or updates what they have; only for lecturers and staff who manage grades */
function IssueCertificate({ organizationId, studentId, groupId, certificate }: IssueCertificateProps) {
  const m = useMessages(certificatePageMessages)
  const membership = useActiveMembership()
  const formatDate = useFormatDate()
  const issue = useIssueCertificate({ organizationId, studentId, groupId })
  const canIssue = !!membership && (membership.role === 'LECTURER' || hasOrganizationPermission({ membership, permission: 'MANAGE_GRADES' }))
  if (!canIssue) return null
  const name = certificate.student.first_name
  const isIssued = certificate.issued_at !== null

  return (
    <div className="grid gap-3 px-[clamp(20px,3.4vw,44px)] pb-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-mist px-4 py-3">
        <p className="min-w-0 flex-1 text-[0.95rem]">{certificate.issued_at ? m.issuedOn({ date: formatDate(certificate.issued_at), name }) : m.notIssuedYet(name)}</p>
        <button type="button" className={`button min-h-11 px-4 text-base ${isIssued ? 'button--ghost' : 'button--primary'}`} disabled={issue.isPending} onClick={() => issue.mutate()}>
          {issue.isPending ? m.issuing : isIssued ? m.issueAgain : m.issueToStudent}
        </button>
      </div>
      <IssueOutcome mutation={issue} name={name} />
    </div>
  )
}

interface IssueOutcomeProps {
  mutation: ReturnType<typeof useIssueCertificate>
  name: string
}

function IssueOutcome({ mutation, name }: IssueOutcomeProps) {
  const m = useMessages(certificatePageMessages)
  if (mutation.isError) return <FormAlert>{isApiError(mutation.error) ? (mutation.error.response?.data?.error ?? m.couldNotIssue) : m.couldNotIssue}</FormAlert>
  if (!mutation.data) return null
  return <FormSuccess>{mutation.data.is_first_issue ? m.justIssued(name) : m.justUpdated}</FormSuccess>
}
