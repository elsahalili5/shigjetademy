import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { AlertCircle, History, RotateCw } from 'lucide-react'
import type { ActivityAction, ActivityEntry } from '@shigjetademy/shared/activity'
import { useClients } from '#/modules/organization/hooks/use-clients'
import { useActivity } from '../hooks/use-activity'
import { ACTIVITY_ACTION_LABELS } from '../utils/labels'
import { ActivityRow, ActivityRowSkeleton } from './activity-row'
import { useMessages } from '#/lib/i18n'
import { activityModuleMessages } from './activity-module.messages'

const SKELETON_ROWS = 6

const isActivityAction = (value: string): value is ActivityAction => value in ACTIVITY_ACTION_LABELS

export function ActivityModule() {
  const m = useMessages(activityModuleMessages)
  const clients = useClients()
  const [organizationId, setOrganizationId] = useState('')
  const [action, setAction] = useState<ActivityAction | ''>('')
  const activity = useActivity({ organizationId: organizationId || undefined, action: action || undefined })

  const hasFilters = !!organizationId || !!action

  const handleActionChange = (value: string) => {
    setAction(isActivityAction(value) ? value : '')
  }

  const handleClearFilters = () => {
    setOrganizationId('')
    setAction('')
  }

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={History} title={m.activity} subtitle={m.whoDidWhatOn} />

      <div className="flex flex-wrap items-center gap-3 px-[clamp(20px,3.4vw,44px)] pb-5">
        <FilterSelect label={m.filterByClient} value={organizationId} onChange={setOrganizationId}>
          <option value="">{m.allClients}</option>
          {(clients.data ?? []).map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect label={m.filterByAction} value={action} onChange={handleActionChange}>
          <option value="">{m.allActions}</option>
          {Object.entries(ACTIVITY_ACTION_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FilterSelect>
      </div>

      <div className="px-[clamp(20px,3.4vw,44px)] pb-8">
        <ActivityList
          status={activity.status}
          entries={activity.data ?? []}
          hasFilters={hasFilters}
          hasNextPage={activity.hasNextPage}
          isLoadingMore={activity.isFetchingNextPage}
          onRetry={() => void activity.refetch()}
          onLoadMore={() => void activity.fetchNextPage()}
          onClearFilters={handleClearFilters}
        />
      </div>
    </div>
  )
}

interface FilterSelectProps {
  label: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
}

function FilterSelect({ label, value, onChange, children }: FilterSelectProps) {
  return (
    <label className="flex items-center">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 cursor-pointer rounded-full border border-rule-strong bg-white px-4 text-[0.98rem] font-medium transition-[border-color,box-shadow] duration-200 hover:border-ink-3 focus:border-green-deep focus:shadow-[0_0_0_3px_var(--green-wash)] focus:outline-none"
      >
        {children}
      </select>
    </label>
  )
}

interface ActivityListProps {
  status: 'pending' | 'error' | 'success'
  entries: ActivityEntry[]
  hasFilters: boolean
  hasNextPage: boolean
  isLoadingMore: boolean
  onRetry: () => void
  onLoadMore: () => void
  onClearFilters: () => void
}

function ActivityList({ status, entries, hasFilters, hasNextPage, isLoadingMore, onRetry, onLoadMore, onClearFilters }: ActivityListProps) {
  const m = useMessages(activityModuleMessages)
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

  if (status === 'success' && entries.length === 0) {
    return (
      <div className="grid justify-items-center gap-3 py-16 text-center">
        <History className="text-ink-3" size={28} strokeWidth={1.6} aria-hidden="true" />
        <p className="font-semibold">{hasFilters ? m.noActivityMatchesThese : m.noActivityYet}</p>
        {hasFilters ? (
          <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={onClearFilters}>
            {m.clearFilters}
          </button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="grid justify-items-center gap-6">
      <ol className="w-full" aria-label={m.activity} aria-busy={status === 'pending'}>
        {status === 'pending'
          ? Array.from({ length: SKELETON_ROWS }, (_, index) => <ActivityRowSkeleton key={index} />)
          : entries.map((entry) => <ActivityRow key={entry.id} entry={entry} shouldLinkOrganization />)}
      </ol>
      {hasNextPage ? (
        <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={onLoadMore} disabled={isLoadingMore}>
          {isLoadingMore ? m.loading : m.loadMore}
        </button>
      ) : null}
    </div>
  )
}
