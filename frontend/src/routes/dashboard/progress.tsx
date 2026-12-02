import { Navigate, createFileRoute } from '@tanstack/react-router'
import { requireOrganizationStudent } from '#/lib/route-guard'
import { useTitle } from '#/lib/use-title'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { isOrganizationStudent } from '#/modules/auth/utils/session-user'
import { MyProgressPage } from '#/modules/my-progress/components/my-progress-page'

// A student's own progress; everyone else goes back to their dashboard (staff read reports under Reports)
export const Route = createFileRoute('/dashboard/progress')({
  beforeLoad: ({ context }) => requireOrganizationStudent(context.queryClient),
  component: DashboardProgressPage,
})

function DashboardProgressPage() {
  useTitle('My progress · Shigjetademy')
  const membership = useActiveMembership()
  // Switching to an organization where they aren't a student, here or in another tab, sends them to its home
  if (!membership || !isOrganizationStudent(membership)) return <Navigate to="/dashboard" />
  return <MyProgressPage organizationId={membership.organization.id} organizationName={membership.organization.name} />
}
