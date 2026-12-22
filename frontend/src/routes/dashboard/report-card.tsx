import { Navigate, createFileRoute } from '@tanstack/react-router'
import { requireOrganizationStudent } from '#/lib/route-guard'
import { useTitle } from '#/lib/use-title'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { isOrganizationStudent } from '#/modules/auth/utils/session-user'
import { ReportCardPage } from '#/modules/performance/components/report-card-page'
import { validateReportSearch } from '#/modules/performance/utils/report-search'

// A student's own report card, opened from My progress
export const Route = createFileRoute('/dashboard/report-card')({
  validateSearch: validateReportSearch,
  beforeLoad: ({ context }) => requireOrganizationStudent(context.queryClient),
  component: DashboardMyReportCardPage,
})

function DashboardMyReportCardPage() {
  useTitle('Report card · Shigjetademy')
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const membership = useActiveMembership()
  if (!membership || !isOrganizationStudent(membership)) return <Navigate to="/dashboard" />
  return (
    <ReportCardPage
      key={membership.organization.id}
      organizationId={membership.organization.id}
      source={{ kind: 'MINE' }}
      termId={search.term_id ?? null}
      onPickTerm={(termId) => void navigate({ search: { term_id: termId } })}
      backTo={{ to: '/dashboard/progress', label: 'Back to My progress' }}
    />
  )
}
