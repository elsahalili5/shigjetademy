import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import type { ReactNode } from 'react'
import { AlertCircle, History, LayoutDashboard, Mail, RotateCw, ShieldCheck } from 'lucide-react'
import { MEMBER_ROLES } from '@shigjetademy/shared/auth'
import type { OrganizationOverview as Overview, OverviewInvitation } from '@shigjetademy/shared/organization'
import type { DateFormat } from '@shigjetademy/shared/organization-settings'
import { useFormatDate } from '#/lib/use-format-date'
import { ActivityRow, ActivityRowSkeleton } from '#/modules/activity/components/activity-row'
import { useOrganizationOverview } from '../hooks/use-organization-overview'
import { MEMBER_ROLE_NOUNS } from '../utils/labels'
import { BreakdownList } from './breakdown-list'
import { StatTile } from './stat-tile'
import { WeeklyChart } from './weekly-chart'
import { createDateFormat, useMessages } from '#/lib/i18n'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { organizationOverviewMessages } from './organization-overview.messages'

const SKELETON_ROWS = 3

type FormatTodayParams = {
  timeZone: string | undefined
  dateFormat: DateFormat
}

/** Today in the organization's own time zone and date order, like "Sunday, 27 December" */
const formatToday = ({ timeZone, dateFormat }: FormatTodayParams) => {
  const parts = createDateFormat({ weekday: 'long', day: 'numeric', month: 'long', timeZone }).formatToParts(new Date())
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? ''
  switch (dateFormat) {
    case 'DAY_MONTH_YEAR':
      return `${part('weekday')}, ${part('day')} ${part('month')}`
    case 'MONTH_DAY_YEAR':
      return `${part('weekday')}, ${part('month')} ${part('day')}`
    default: {
      const unknown: never = dateFormat
      throw new Error(`Unknown date format: ${String(unknown)}`)
    }
  }
}

interface OrganizationOverviewProps {
  organizationId: string
  organizationName: string
}

/** The owner's landing page: real numbers about the organization, what needs attention, recent activity and first steps. */
export function OrganizationOverview({ organizationId, organizationName }: OrganizationOverviewProps) {
  const m = useMessages(organizationOverviewMessages)
  const overview = useOrganizationOverview(organizationId)
  const membership = useActiveMembership()
  const today = formatToday({ timeZone: membership?.organization.time_zone, dateFormat: membership?.organization.date_format ?? 'DAY_MONTH_YEAR' })

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={LayoutDashboard} title={m.overview} subtitle={`${today} · ${organizationName}`} />

      <div className="max-w-[1180px] px-[clamp(20px,3.4vw,44px)] pb-10">
        <OverviewContent status={overview.status} overview={overview.data} onRetry={() => void overview.refetch()} />
      </div>
    </div>
  )
}

interface OverviewContentProps {
  status: 'pending' | 'error' | 'success'
  overview?: Overview
  onRetry: () => void
}

function OverviewContent({ status, overview, onRetry }: OverviewContentProps) {
  const m = useMessages(organizationOverviewMessages)
  if (status === 'error') {
    return (
      <div className="grid justify-items-center gap-3 py-16 text-center" role="alert">
        <AlertCircle className="text-coral-deep" size={28} strokeWidth={1.8} aria-hidden="true" />
        <p className="font-semibold">{m.weCouldnTLoad}</p>
        <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={onRetry}>
          <RotateCw size={16} strokeWidth={2} aria-hidden="true" />
          {m.tryAgain}
        </button>
      </div>
    )
  }

  return (
    <div className="grid gap-6">
      {overview ? <OrganizationCounts counts={overview.counts} /> : <StatTilesSkeleton />}

      <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5 max-[1100px]:grid-cols-1">
        <section className="rounded-card border border-rule p-5" aria-labelledby="overview-growth">
          <h2 id="overview-growth" className="text-[1.15rem] font-[650]">
            {m.growth}
          </h2>
          <p className="mt-1 text-[0.93rem] text-ink-3">{m.membersWhoJoinedLast}</p>
          {overview ? <WeeklyChart metricLabel={m.newMembers} weeks={overview.members_per_week} /> : <ChartSkeleton />}
        </section>

        <section className="rounded-card border border-rule p-5" aria-labelledby="overview-roles">
          <h2 id="overview-roles" className="text-[1.15rem] font-[650]">
            {m.teamByRole}
          </h2>
          {overview ? (
            <BreakdownList rows={MEMBER_ROLES.map((role) => ({ key: role, label: MEMBER_ROLE_NOUNS[role].other, count: overview.members_by_role[role] }))} />
          ) : (
            <ChartSkeleton />
          )}
        </section>
      </div>

      <div className="grid gap-6">
        <OverviewCard id="overview-attention" title={m.needsAttention}>
          {overview ? <AttentionList invitations={overview.pending_invitations} /> : <SkeletonRows />}
        </OverviewCard>
        <OverviewCard id="overview-activity" title={m.recentActivity}>
          {overview ? <RecentActivity activity={overview.activity} /> : <SkeletonRows />}
        </OverviewCard>
      </div>
    </div>
  )
}

interface OverviewCardProps {
  id: string
  title: string
  children: ReactNode
}

function OverviewCard({ id, title, children }: OverviewCardProps) {
  return (
    <section className="min-w-0 rounded-card border border-rule" aria-labelledby={id}>
      <h2 id={id} className="border-b border-rule px-5 py-4 text-[1.15rem] font-[650]">
        {title}
      </h2>
      {children}
    </section>
  )
}

interface OrganizationCountsProps {
  counts: Overview['counts']
}

function OrganizationCounts({ counts }: OrganizationCountsProps) {
  const m = useMessages(organizationOverviewMessages)
  return (
    <dl className="grid grid-cols-3 gap-3 max-[640px]:grid-cols-1">
      <StatTile label={m.members} value={counts.members} detail={m.activeAcross} />
      <StatTile label={m.schoolAdmins} value={counts.admins} detail={m.canManage} />
      <StatTile label={m.pendingInvitations} value={counts.pending_invitations} detail={m.notAccepted} />
    </dl>
  )
}

interface AttentionListProps {
  invitations: OverviewInvitation[]
}

function AttentionList({ invitations }: AttentionListProps) {
  const m = useMessages(organizationOverviewMessages)
  const formatDate = useFormatDate()

  if (invitations.length === 0) {
    return (
      <div className="grid justify-items-center gap-2 px-5 py-10 text-center">
        <ShieldCheck className="text-green-deep" size={24} strokeWidth={1.7} aria-hidden="true" />
        <p className="text-ink-2">{m.nothingNeedsYourAttention}</p>
      </div>
    )
  }

  return (
    <ul>
      {invitations.map((invitation) => (
        <li key={invitation.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-rule px-5 py-4 last:border-b-0">
          <span className="grid size-10 flex-none place-items-center rounded-full bg-kraft-wash text-kraft-ink" aria-hidden="true">
            <Mail size={18} strokeWidth={1.8} />
          </span>
          <span className="grid min-w-[200px] flex-1 gap-0.5 leading-tight">
            <span className="font-semibold break-all">{invitation.email}</span>
            <span className="text-[0.88rem] text-ink-3">{m.invitationExpires(formatDate(invitation.expires_at))}</span>
          </span>
          {invitation.is_expiring_soon ? <span className="chip chip--kraft">{m.expiresWithin48Hours}</span> : null}
        </li>
      ))}
    </ul>
  )
}

interface RecentActivityProps {
  activity: Overview['activity']
}

function RecentActivity({ activity }: RecentActivityProps) {
  const m = useMessages(organizationOverviewMessages)
  if (activity.length === 0) {
    return (
      <div className="grid justify-items-center gap-2 px-5 py-10 text-center">
        <History className="text-ink-3" size={24} strokeWidth={1.6} aria-hidden="true" />
        <p className="text-ink-2">{m.noActivityYet}</p>
      </div>
    )
  }

  return (
    <ol className="px-5" aria-label={m.recentActivity}>
      {activity.map((entry) => (
        <ActivityRow key={entry.id} entry={entry} shouldLinkOrganization={false} />
      ))}
    </ol>
  )
}

function SkeletonRows() {
  const m = useMessages(organizationOverviewMessages)
  return (
    <ul className="px-5" aria-busy="true" aria-label={m.loading}>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <ActivityRowSkeleton key={index} />
      ))}
    </ul>
  )
}

function StatTilesSkeleton() {
  const m = useMessages(organizationOverviewMessages)
  return (
    <div className="grid grid-cols-3 gap-3 max-[640px]:grid-cols-1" aria-busy="true" aria-label={m.loading}>
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="h-[124px] animate-pulse rounded-card bg-mist" />
      ))}
    </div>
  )
}

function ChartSkeleton() {
  const m = useMessages(organizationOverviewMessages)
  return <div className="mt-4 h-[200px] animate-pulse rounded-xl bg-mist" aria-busy="true" aria-label={m.loading} />
}
