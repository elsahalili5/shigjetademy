import { Navigate, createFileRoute, redirect } from '@tanstack/react-router'
import { getSessionMembership } from '#/lib/route-guard'
import { useTitle } from '#/lib/use-title'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { LecturerPerformancePage } from '#/modules/lecturers/components/lecturer-performance-page'
import { isLecturersManager } from '#/modules/lecturers/utils/permissions'

// Its own page, not inside the Lecturers list, which has no outlet; only the owner and admins with Lecturers read a lecturer's performance
export const Route = createFileRoute('/dashboard/lecturers_/$lecturerId')({
  beforeLoad: ({ context }) => {
    if (!isLecturersManager(getSessionMembership(context.queryClient))) {
      throw redirect({ to: '/dashboard' })
    }
  },
  component: DashboardLecturerPage,
})

function DashboardLecturerPage() {
  useTitle('Lecturer · Shigjetademy')
  const { lecturerId } = Route.useParams()
  const membership = useActiveMembership()
  // Switching to an organization where they can't, here or in another tab, sends them to its home
  if (!membership || !isLecturersManager(membership)) return <Navigate to="/dashboard" />
  return <LecturerPerformancePage organizationId={membership.organization.id} lecturerId={lecturerId} />
}
