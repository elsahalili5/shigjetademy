import { Navigate, createFileRoute } from '@tanstack/react-router'
import { requireOrganizationGuardian } from '#/lib/route-guard'
import { useTitle } from '#/lib/use-title'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { isOrganizationGuardian } from '#/modules/auth/utils/session-user'
import { ReportCardPage } from '#/modules/performance/components/report-card-page'
import { validateReportSearch } from '#/modules/performance/utils/report-search'

// A linked child's report card for their parent, opened from the child's page
export const Route = createFileRoute('/dashboard/my-children_/$studentId_/report-card')({
  validateSearch: validateReportSearch,
  beforeLoad: ({ context }) => requireOrganizationGuardian(context.queryClient),
  component: DashboardChildReportCardPage,
})

function DashboardChildReportCardPage() {
  useTitle('Report card · Shigjetademy')
  const { studentId } = Route.useParams()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const membership = useActiveMembership()
  if (!membership || !isOrganizationGuardian(membership)) return <Navigate to="/dashboard" />
  return (
    <ReportCardPage
      key={membership.organization.id}
      organizationId={membership.organization.id}
      source={{ kind: 'CHILD', studentId }}
      termId={search.term_id ?? null}
      onPickTerm={(termId) => void navigate({ search: { term_id: termId } })}
      backTo={{ to: `/dashboard/my-children/${studentId}`, label: 'Back to my child' }}
    />
  )
}
