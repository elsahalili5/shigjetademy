import { Navigate, createFileRoute } from '@tanstack/react-router'
import { requireOrganizationStudent } from '#/lib/route-guard'
import { useTitle } from '#/lib/use-title'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { isOrganizationStudent } from '#/modules/auth/utils/session-user'
import { MyCertificatesPage } from '#/modules/performance/components/my-certificates-page'

// A student's own certificates of completion; everyone else goes back to their dashboard
export const Route = createFileRoute('/dashboard/my-certificates')({
  beforeLoad: ({ context }) => requireOrganizationStudent(context.queryClient),
  component: DashboardMyCertificatesPage,
})

function DashboardMyCertificatesPage() {
  useTitle('Certificates · Shigjetademy')
  const membership = useActiveMembership()
  // Switching to an organization where they aren't a student, here or in another tab, sends them to its home
  if (!membership || !isOrganizationStudent(membership)) return <Navigate to="/dashboard" />
  return <MyCertificatesPage organizationId={membership.organization.id} organizationName={membership.organization.name} />
}
