import { useRef, useState } from 'react'
import { Megaphone } from 'lucide-react'
import type { MemberRole } from '@shigjetademy/shared/auth'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { TableAddButton } from '#/components/TableToolbar'
import { useAnnouncements } from '../hooks/use-announcements'
import { AnnouncementDetailPane, NoAnnouncementSelected } from './announcement-detail'
import { AnnouncementFormDialog } from './announcement-form-dialog'
import { AnnouncementFilters } from './announcement-filters'
import { AnnouncementList } from './announcement-list'
import { filterAnnouncements } from '../utils/filter-announcements'
import type { AnnouncementFilter } from '../utils/filter-announcements'
import { useMessages } from '#/lib/i18n'
import { announcementsPageMessages } from './announcements-page.messages'

const WRITER_ROLES: readonly MemberRole[] = ['OWNER', 'ADMIN', 'LECTURER']

interface AnnouncementsPageProps {
  organizationId: string
  organizationName: string
  role: MemberRole
}

/** Official notices: the member's announcements on the left, the open one on the right (below it on narrow screens) */
export function AnnouncementsPage({ organizationId, organizationName, role }: AnnouncementsPageProps) {
  const m = useMessages(announcementsPageMessages)
  const announcements = useAnnouncements(organizationId)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<AnnouncementFilter>('ALL')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const canWrite = WRITER_ROLES.includes(role)
  const isFiltered = filter !== 'ALL' || search.trim() !== ''
  const shown = announcements.data ? filterAnnouncements({ announcements: announcements.data, filter, search }) : undefined

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={Megaphone} title={m.announcements} subtitle={m.subtitle(organizationName)} />
      <div className="flex flex-wrap items-center justify-between gap-3 px-[clamp(20px,3.4vw,44px)] pb-5">
        <AnnouncementFilters search={search} onSearchChange={setSearch} filter={filter} onFilterChange={setFilter} canWrite={canWrite} />
        {canWrite ? <TableAddButton label={m.newAnnouncement} onClick={() => dialogRef.current?.showModal()} /> : null}
      </div>
      <div className="grid flex-1 grid-cols-[minmax(260px,360px)_minmax(0,1fr)] items-stretch px-[clamp(20px,3.4vw,44px)] pb-10 max-[1000px]:grid-cols-1">
        <section className="min-h-[320px] overflow-hidden rounded-l-card border border-rule max-[1000px]:rounded-card" aria-label={m.yourAnnouncements}>
          <AnnouncementList status={announcements.status} announcements={shown} isFiltered={isFiltered} selectedId={selectedId} onSelect={setSelectedId} onRetry={() => void announcements.refetch()} />
        </section>
        <section className="flex min-h-[420px] min-w-0 flex-col rounded-r-card border border-l-0 border-rule max-[1000px]:mt-4 max-[1000px]:rounded-card max-[1000px]:border-l" aria-label={m.announcement}>
          {selectedId ? <AnnouncementDetailPane key={selectedId} organizationId={organizationId} announcementId={selectedId} /> : <NoAnnouncementSelected />}
        </section>
      </div>
      {canWrite ? <AnnouncementFormDialog dialogRef={dialogRef} organizationId={organizationId} onSaved={setSelectedId} /> : null}
    </div>
  )
}
