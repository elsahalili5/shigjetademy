import { useId } from 'react'
import { Award, Download } from 'lucide-react'
import type { GradeGroup } from '@shigjetademy/shared/grades'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import type { DashboardPageHeaderBackTo } from '#/components/DashboardPageHeader'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useCertificate } from '../hooks/use-certificate'
import { useStudentReport } from '../hooks/use-student-report'
import { isNotFoundError } from '../utils/not-found'
import { CourseCertificate } from './course-certificate'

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
  const report = useStudentReport({ organizationId, studentId, termId: null })
  const groups = report.data?.groups.map((entry) => entry.group) ?? []
  const pickedId = groups.some((group) => group.id === groupId) ? groupId : (groups[0]?.id ?? null)
  const certificate = useCertificate({ organizationId, studentId, groupId: pickedId })
  const subtitle = report.data ? `${report.data.student.first_name} ${report.data.student.last_name}` : 'Certificate of completion'

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto print:h-auto print:overflow-visible">
      <div className="print:hidden">
        <DashboardPageHeader icon={Award} title="Certificate" subtitle={subtitle} backTo={backTo}>
          {certificate.data ? (
            <>
              <GroupPicker groups={groups} groupId={pickedId} onPick={onPickGroup} />
              <button type="button" className="button button--primary min-h-11 px-4 text-base" onClick={() => window.print()}>
                <Download size={17} strokeWidth={2} aria-hidden="true" />
                Download PDF
              </button>
            </>
          ) : null}
        </DashboardPageHeader>
        {certificate.data ? <p className="px-[clamp(20px,3.4vw,44px)] pb-4 text-[0.93rem] text-ink-2">In the print window, choose “Save as PDF” and landscape.</p> : null}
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
  if (report.status === 'error' && isNotFoundError(report.error)) return <EmptyMessage icon={Award} title="Student not found." text="They aren’t in any of the groups you can report on." />
  if (report.status === 'error') return <LoadError what="certificate" onRetry={() => void report.refetch()} />
  if (report.data && !hasGroups) return <EmptyMessage icon={Award} title="No course to certify." text="A certificate is for one of the student’s groups, and they aren’t in any you reach." />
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
  const id = useId()
  if (groups.length < 2) return null
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-[0.95rem] font-semibold">
      Course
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
