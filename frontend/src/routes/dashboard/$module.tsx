import { Construction } from 'lucide-react'
import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import { adminModuleBySlug } from '#/lib/admin-modules'
import type { AdminModule } from '#/lib/admin-modules'
import { getSessionUser, refuseHomeOnlyMember } from '#/lib/route-guard'
import { useTitle } from '#/lib/use-title'
import { moduleBySlug } from '#/lib/modules'
import type { Module } from '#/lib/modules'
import { ActivityModule } from '#/modules/activity/components/activity-module'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { useAuth } from '#/modules/auth/hooks/use-auth'
import { isOrganizationOwner, isPlatformAdmin } from '#/modules/auth/utils/session-user'
import { ClientsModule } from '#/modules/organization/components/clients-module'
import { OwnerMessagesModule } from '#/modules/organization/components/owner-messages-module'
import { StatisticsModule } from '#/modules/organization/components/statistics-module'
import { PlatformPaymentsModule } from '#/modules/payments/components/platform-payments-module'
import { PlatformSettingsPage } from '#/modules/platform-settings/components/platform-settings-page'

export const Route = createFileRoute('/dashboard/$module')({
  // The platform admin only has the platform modules, organization staff only the school ones, students only My school, lecturers only My teaching and guardians only My children
  beforeLoad: ({ context, params }) => {
    refuseHomeOnlyMember(context.queryClient)
    const user = getSessionUser(context.queryClient)
    const isAdmin = !!user && isPlatformAdmin(user)
    if (isAdmin && !adminModuleBySlug(params.module)) {
      throw redirect({ to: '/dashboard/$module', params: { module: 'clients' } })
    }
    // The school modules' Messages became the Communication group's Inbox
    if (!isAdmin && params.module === 'messages') {
      throw redirect({ to: '/dashboard/inbox' })
    }
    if (!isAdmin && !moduleBySlug(params.module)) {
      throw redirect({ to: '/dashboard' })
    }
  },
  component: DashboardModulePage,
})

/** One module on the dashboard's white panel */
function DashboardModulePage() {
  const auth = useAuth()
  const membership = useActiveMembership()
  const { module: slug } = Route.useParams()
  const adminModule = auth.user && isPlatformAdmin(auth.user) ? adminModuleBySlug(slug) : undefined
  const schoolModule = moduleBySlug(slug)
  const isOwner = isOrganizationOwner(membership)

  if (adminModule) return <AdminModulePage module={adminModule} />
  // The route guard already sent unknown modules back to the dashboard
  if (!schoolModule) return null
  return <NotBuilt mod={schoolModule} isOwner={isOwner} />
}

interface AdminModulePageProps {
  module: AdminModule
}

function AdminModulePage({ module }: AdminModulePageProps) {
  useTitle(`${module.name} · Shigjetademy`)
  switch (module.slug) {
    case 'clients':
      return <ClientsModule />
    case 'statistics':
      return <StatisticsModule />
    case 'payments':
      return <PlatformPaymentsModule />
    case 'activity':
      return <ActivityModule />
    case 'owner-messages':
      return <OwnerMessagesModule />
    case 'settings':
      return <PlatformSettingsPage />
    default: {
      const unknown: never = module.slug
      throw new Error(`Unknown admin module: ${String(unknown)}`)
    }
  }
}

interface NotBuiltProps {
  mod: Module
  isOwner: boolean
}

/** School modules only exist on the sidebar so far */
function NotBuilt({ mod, isOwner }: NotBuiltProps) {
  useTitle(`${mod.name} · Shigjetademy`)
  const Icon = mod.icon
  return (
    <div className="grid h-full place-items-center bg-linear-to-b from-green-wash to-white to-40% p-8 text-center">
      <div className="grid max-w-[40ch] justify-items-center gap-4">
        <span className="grid size-16 place-items-center rounded-[18px] bg-white text-green-deep shadow-card" aria-hidden="true">
          <Icon size={28} strokeWidth={1.6} />
        </span>
        <h1 className="font-display text-[1.9rem] leading-tight font-[680] tracking-[-0.03em]">{mod.name}</h1>
        <p className="text-ink-2">{mod.tagline}</p>
        <p className="inline-flex items-center gap-2 text-[0.95rem] text-ink-3">
          <Construction size={16} strokeWidth={1.9} aria-hidden="true" />
          This module isn’t built yet.
        </p>
        {isOwner ? (
          <Link className="button button--primary" to="/dashboard/overview">
            Back to Overview
          </Link>
        ) : null}
      </div>
    </div>
  )
}
