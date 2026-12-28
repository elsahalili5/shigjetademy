import { createFileRoute, redirect } from '@tanstack/react-router'
import { getSessionMembership, getSessionUser } from '#/lib/route-guard'
import { isOrganizationGuardian, isOrganizationLecturer, isOrganizationOwner, isOrganizationStudent, isPlatformAdmin } from '#/modules/auth/utils/session-user'
import { isStudentsManager } from '#/modules/students/utils/permissions'

// The dashboard opens on the platform Overview for the platform admin, the Overview for the active organization's owner, My school for students, My teaching for lecturers, My children for guardians,
// Students for school admins who keep student records, and the calendar, which every member reads, for everyone else
export const Route = createFileRoute('/dashboard/')({
  beforeLoad: ({ context }) => {
    const user = getSessionUser(context.queryClient)
    if (user && isPlatformAdmin(user)) {
      throw redirect({ to: '/dashboard/$module', params: { module: 'statistics' } })
    }
    const membership = getSessionMembership(context.queryClient)
    if (isOrganizationOwner(membership)) {
      throw redirect({ to: '/dashboard/overview' })
    }
    if (isOrganizationStudent(membership)) {
      throw redirect({ to: '/dashboard/my-school' })
    }
    if (isOrganizationLecturer(membership)) {
      throw redirect({ to: '/dashboard/my-teaching' })
    }
    if (isOrganizationGuardian(membership)) {
      throw redirect({ to: '/dashboard/my-children' })
    }
    if (isStudentsManager(membership)) {
      throw redirect({ to: '/dashboard/students' })
    }
    throw redirect({ to: '/dashboard/academic-periods' })
  },
})
