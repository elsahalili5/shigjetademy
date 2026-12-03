import { Navigate, createFileRoute } from '@tanstack/react-router'
import { requireOrganizationStudent } from '#/lib/route-guard'
import { useTitle } from '#/lib/use-title'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { isOrganizationStudent } from '#/modules/auth/utils/session-user'
import { MyPaymentsPage } from '#/modules/payments/components/my-payments-page'
import { validatePaymentsSearch } from '#/modules/payments/utils/payments-search'

// A student's own payments; everyone else goes back to their dashboard
export const Route = createFileRoute('/dashboard/my-payments')({
  validateSearch: validatePaymentsSearch,
  beforeLoad: ({ context }) => requireOrganizationStudent(context.queryClient),
  component: DashboardMyPaymentsPage,
})

function DashboardMyPaymentsPage() {
  useTitle('Payments · Shigjetademy')
  const { payment } = Route.useSearch()
  const membership = useActiveMembership()
  // Switching to an organization where they aren't a student, here or in another tab, sends them to its home
  if (!membership || !isOrganizationStudent(membership)) return <Navigate to="/dashboard" />
  return <MyPaymentsPage organizationId={membership.organization.id} organizationName={membership.organization.name} paymentReturn={payment} />
}
