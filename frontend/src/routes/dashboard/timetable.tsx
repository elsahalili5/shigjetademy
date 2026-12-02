import { Navigate, createFileRoute } from '@tanstack/react-router'
import { requireOrganizationStudent } from '#/lib/route-guard'
import { useTitle } from '#/lib/use-title'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { isOrganizationStudent } from '#/modules/auth/utils/session-user'
import { TimetablePage } from '#/modules/timetable/components/timetable-page'

// A student's weekly timetable; everyone else goes back to their dashboard (admins plan the week under Schedule)
export const Route = createFileRoute('/dashboard/timetable')({
  beforeLoad: ({ context }) => requireOrganizationStudent(context.queryClient),
  component: DashboardTimetablePage,
})

function DashboardTimetablePage() {
  useTitle('Timetable · Shigjetademy')
  const membership = useActiveMembership()
  // Switching to an organization where they aren't a student, here or in another tab, sends them to its home
  if (!membership || !isOrganizationStudent(membership)) return <Navigate to="/dashboard" />
  const { organization } = membership
  return <TimetablePage organizationId={organization.id} organizationName={organization.name} weekStart={organization.week_start} timeZone={organization.time_zone} />
}
