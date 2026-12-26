import { Navigate, createFileRoute, redirect } from '@tanstack/react-router'
import { getSessionMembership } from '#/lib/route-guard'
import { useTitle } from '#/lib/use-title'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { CertificatePage } from '#/modules/performance/components/certificate-page'
import { isReportsMember } from '#/modules/performance/utils/permissions'
import { toReportSearch, validateReportSearch } from '#/modules/performance/utils/report-search'

// A student's certificate of completion for staff and lecturers, opened from their report; the same people as Reports may open it
export const Route = createFileRoute('/dashboard/performance_/$studentId_/certificate')({
  validateSearch: validateReportSearch,
  beforeLoad: ({ context }) => {
    if (!isReportsMember(getSessionMembership(context.queryClient))) {
      throw redirect({ to: '/dashboard' })
    }
  },
  component: DashboardStudentCertificatePage,
})

function DashboardStudentCertificatePage() {
  useTitle('Certificate · Shigjetademy')
  const { studentId } = Route.useParams()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const membership = useActiveMembership()
  if (!membership || !isReportsMember(membership)) return <Navigate to="/dashboard" />
  return (
    <CertificatePage
      key={membership.organization.id}
      organizationId={membership.organization.id}
      studentId={studentId}
      groupId={search.group_id ?? null}
      onPickGroup={(groupId) => void navigate({ search: (current) => ({ ...current, group_id: groupId }) })}
      backTo={{ to: `/dashboard/performance/${studentId}`, label: 'Back to the report', search: toReportSearch({ termId: search.term_id ?? null, groupId: search.group_id ?? null }) }}
    />
  )
}
