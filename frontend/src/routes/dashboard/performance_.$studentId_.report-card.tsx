import { Navigate, createFileRoute, redirect } from '@tanstack/react-router'
import { getSessionMembership } from '#/lib/route-guard'
import { useTitle } from '#/lib/use-title'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { ReportCardPage } from '#/modules/performance/components/report-card-page'
import { isReportsMember } from '#/modules/performance/utils/permissions'
import { toReportSearch, validateReportSearch } from '#/modules/performance/utils/report-search'

// A student's report card for staff and lecturers, opened from their report; the same people as Reports may open it
export const Route = createFileRoute('/dashboard/performance_/$studentId_/report-card')({
  validateSearch: validateReportSearch,
  beforeLoad: ({ context }) => {
    if (!isReportsMember(getSessionMembership(context.queryClient))) {
      throw redirect({ to: '/dashboard' })
    }
  },
  component: DashboardStudentReportCardPage,
})

function DashboardStudentReportCardPage() {
  useTitle('Report card · Shigjetademy')
  const { studentId } = Route.useParams()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const membership = useActiveMembership()
  if (!membership || !isReportsMember(membership)) return <Navigate to="/dashboard" />
  return (
    <ReportCardPage
      key={membership.organization.id}
      organizationId={membership.organization.id}
      source={{ kind: 'STAFF', studentId }}
      termId={search.term_id ?? null}
      onPickTerm={(termId) => void navigate({ search: (current) => ({ ...current, term_id: termId }) })}
      backTo={{ to: `/dashboard/performance/${studentId}`, label: 'Back to the report', search: toReportSearch({ termId: search.term_id ?? null, groupId: search.group_id ?? null }) }}
    />
  )
}
