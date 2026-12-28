import { Link } from '@tanstack/react-router'
import { Award } from 'lucide-react'
import { LoadError } from '#/components/LoadError'
import { SectionCard } from '#/components/SectionCard'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useFormatDate } from '#/lib/use-format-date'
import { useCertificateStatuses } from '../hooks/use-certificate-statuses'
import { toReportSearch } from '../utils/report-search'
import { useMessages } from '#/lib/i18n'
import { studentCertificatesSectionMessages } from './student-certificates-section.messages'

interface StudentCertificatesSectionProps {
  organizationId: string
  studentId: string
}

/** On the student's page: each of their courses, whether its certificate was issued, and a link to open, print or issue it */
export function StudentCertificatesSection({ organizationId, studentId }: StudentCertificatesSectionProps) {
  const m = useMessages(studentCertificatesSectionMessages)
  const statuses = useCertificateStatuses({ organizationId, studentId })
  return (
    <SectionCard title={m.certificates}>
      <StudentCertificatesContent studentId={studentId} statuses={statuses} />
    </SectionCard>
  )
}

interface StudentCertificatesContentProps {
  studentId: string
  statuses: ReturnType<typeof useCertificateStatuses>
}

function StudentCertificatesContent({ studentId, statuses }: StudentCertificatesContentProps) {
  const m = useMessages(studentCertificatesSectionMessages)
  const formatDate = useFormatDate()
  if (statuses.status === 'error') return <LoadError what={m.certificates} onRetry={() => void statuses.refetch()} />
  if (!statuses.data) return <SkeletonRows />
  if (statuses.data.length === 0) return <p className="px-5 py-4 text-ink-2">{m.noGroups}</p>
  return (
    <ul aria-label={m.certificates}>
      {statuses.data.map(({ group, issued_at: issuedAt }) => (
        <li key={group.id} className="flex flex-wrap items-center gap-3 border-b border-rule px-5 py-3 last:border-b-0">
          <Award className={`flex-none ${issuedAt ? 'text-green-deep' : 'text-ink-3'}`} size={18} strokeWidth={1.9} aria-hidden="true" />
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="font-semibold break-words">
              {group.course_name} · {group.name}
            </span>
            <span className={`text-[0.93rem] ${issuedAt ? 'text-green-deep' : 'text-ink-3'}`}>{issuedAt ? m.issuedOn(formatDate(issuedAt)) : m.notIssuedYet}</span>
          </span>
          <Link
            to="/dashboard/performance/$studentId/certificate"
            params={{ studentId }}
            search={toReportSearch({ termId: null, groupId: group.id })}
            className="button button--ghost min-h-9 px-3.5 text-[0.95rem]"
            aria-label={m.openFor(group.course_name)}
          >
            {m.open}
          </Link>
        </li>
      ))}
    </ul>
  )
}
