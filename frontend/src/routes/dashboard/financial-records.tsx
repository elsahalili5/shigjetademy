import { Navigate, createFileRoute, redirect } from '@tanstack/react-router'
import { getSessionMembership } from '#/lib/route-guard'
import { useTitle } from '#/lib/use-title'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { FinancialRecordsPage } from '#/modules/financial-records/components/financial-records-page'
import { isPaymentsManager } from '#/modules/payments/utils/permissions'

// The owner and school admins with Money keep the financial records; everyone else goes back to their dashboard
export const Route = createFileRoute('/dashboard/financial-records')({
  beforeLoad: ({ context }) => {
    if (!isPaymentsManager(getSessionMembership(context.queryClient))) {
      throw redirect({ to: '/dashboard' })
    }
  },
  component: DashboardFinancialRecordsPage,
})

function DashboardFinancialRecordsPage() {
  useTitle('Financial records · Shigjetademy')
  const membership = useActiveMembership()
  // Switching to an organization where they can't, here or in another tab, sends them to its home
  if (!membership || !isPaymentsManager(membership)) return <Navigate to="/dashboard" />
  return <FinancialRecordsPage organizationId={membership.organization.id} organizationName={membership.organization.name} />
}
