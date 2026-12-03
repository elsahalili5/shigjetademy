import { Navigate, createFileRoute, redirect } from '@tanstack/react-router'
import { getSessionMembership, getSessionUser } from '#/lib/route-guard'
import { useTitle } from '#/lib/use-title'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { useAuth } from '#/modules/auth/hooks/use-auth'
import { isPlatformAdmin } from '#/modules/auth/utils/session-user'
import { PaymentsPage } from '#/modules/payments/components/payments-page'
import { PlatformPaymentsModule } from '#/modules/payments/components/platform-payments-module'
import { isPaymentsManager } from '#/modules/payments/utils/permissions'

// The owner and school admins with Money see the institution's payments, the platform admin everyone's; everyone else goes back to their dashboard (students pay under My payments)
export const Route = createFileRoute('/dashboard/payments')({
  beforeLoad: ({ context }) => {
    const user = getSessionUser(context.queryClient)
    if (!(user && isPlatformAdmin(user)) && !isPaymentsManager(getSessionMembership(context.queryClient))) {
      throw redirect({ to: '/dashboard' })
    }
  },
  component: DashboardPaymentsPage,
})

function DashboardPaymentsPage() {
  useTitle('Payments · Shigjetademy')
  const auth = useAuth()
  const membership = useActiveMembership()
  if (auth.user && isPlatformAdmin(auth.user)) return <PlatformPaymentsModule />
  // Switching to an organization where they can't, here or in another tab, sends them to its home
  if (!membership || !isPaymentsManager(membership)) return <Navigate to="/dashboard" />
  return <PaymentsPage organizationId={membership.organization.id} organizationName={membership.organization.name} />
}
