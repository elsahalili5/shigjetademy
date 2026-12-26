import { UsersRound } from 'lucide-react'
import type { MyChild } from '@shigjetademy/shared/guardians'
import type { WeekStart } from '@shigjetademy/shared/organization-settings'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useMyChildren } from '../hooks/use-my-children'
import { ChildSummaryCard } from './child-summary-card'
import { GuardianWelcomeBanner } from './guardian-welcome-banner'
import { useMessages } from '#/lib/i18n'
import { myChildrenPageMessages } from './my-children-page.messages'

interface MyChildrenPageProps {
  organizationId: string
  organizationName: string
  /** The organization's week and time zone, for each child's day at a glance */
  weekStart: WeekStart
  timeZone: string
}

/** A guardian's home: each linked child at a glance, with today, what is due and a way into their lessons, assignments, tests and progress */
export function MyChildrenPage({ organizationId, organizationName, weekStart, timeZone }: MyChildrenPageProps) {
  const m = useMessages(myChildrenPageMessages)
  const children = useMyChildren(organizationId)

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={UsersRound} title={m.myChildren} subtitle={`${organizationName} · ${m.subtitle}`} />
      {/* Spans the panel's full width, inside the page's side padding */}
      <div className="px-[clamp(20px,3.4vw,44px)] pb-5">
        <GuardianWelcomeBanner organizationName={organizationName} linkedChildren={children.data} />
      </div>
      <div className="grid gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        <ChildList status={children.status} items={children.data} organizationId={organizationId} weekStart={weekStart} timeZone={timeZone} onRetry={() => void children.refetch()} />
      </div>
    </div>
  )
}

interface ChildListProps {
  status: 'pending' | 'error' | 'success'
  items?: MyChild[]
  organizationId: string
  weekStart: WeekStart
  timeZone: string
  onRetry: () => void
}

function ChildList({ status, items, organizationId, weekStart, timeZone, onRetry }: ChildListProps) {
  const m = useMessages(myChildrenPageMessages)
  if (status === 'error') return <LoadError what={m.yourChildren} onRetry={onRetry} />
  if (!items) return <SkeletonRows />
  if (items.length === 0) return <EmptyMessage icon={UsersRound} title={m.noChildrenLinkedYet} text={m.whenYourSchoolLinks} />
  return (
    <ul aria-label={m.children} className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-4">
      {items.map((child) => (
        <ChildSummaryCard key={child.id} organizationId={organizationId} child={child} weekStart={weekStart} timeZone={timeZone} />
      ))}
    </ul>
  )
}
