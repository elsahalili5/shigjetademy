import { TrendingUp } from 'lucide-react'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import type { ReportSearch } from '../utils/report-search'
import { GroupOverview } from './group-overview'
import { useMessages } from '#/lib/i18n'
import { performancePageMessages } from './performance-page.messages'

interface PerformancePageProps {
  organizationId: string
  organizationName: string
  search: ReportSearch
  onSearchChange: (search: ReportSearch) => void
}

/** Progress reports built from the grades already recorded: how each group did in a term */
export function PerformancePage({ organizationId, organizationName, search, onSearchChange }: PerformancePageProps) {
  const m = useMessages(performancePageMessages)
  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={TrendingUp} title={m.reports} subtitle={`${organizationName} · ${m.subtitle}`} />
      <GroupOverview organizationId={organizationId} search={search} onSearchChange={onSearchChange} />
    </div>
  )
}
