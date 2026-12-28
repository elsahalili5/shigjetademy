import { useId } from 'react'
import { Search } from 'lucide-react'
import { useMessages } from '#/lib/i18n'
import { ANNOUNCEMENT_FILTERS, READER_FILTERS } from '../utils/filter-announcements'
import type { AnnouncementFilter } from '../utils/filter-announcements'
import { announcementFiltersMessages } from './announcement-filters.messages'

interface AnnouncementFiltersProps {
  search: string
  onSearchChange: (search: string) => void
  filter: AnnouncementFilter
  onFilterChange: (filter: AnnouncementFilter) => void
  /** People who write announcements also filter by status; readers only by unread */
  canWrite: boolean
}

const isAnnouncementFilter = (value: string): value is AnnouncementFilter => ANNOUNCEMENT_FILTERS.some((filter) => filter === value)

/** A search box and a "Show" dropdown above the announcements list */
export function AnnouncementFilters({ search, onSearchChange, filter, onFilterChange, canWrite }: AnnouncementFiltersProps) {
  const m = useMessages(announcementFiltersMessages)
  const searchId = useId()
  const selectId = useId()
  const options = canWrite ? ANNOUNCEMENT_FILTERS : READER_FILTERS

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2 max-[560px]:basis-full">
      <div className="relative w-[min(100%,340px)] min-w-0 max-[560px]:flex-1">
        <label htmlFor={searchId} className="visually-hidden">
          {m.search}
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3" size={17} strokeWidth={2} aria-hidden="true" />
        <input
          id={searchId}
          type="search"
          placeholder={m.searchPlaceholder}
          className="min-h-11 w-full rounded-full border border-rule-strong bg-white pr-4 pl-10 text-base transition-[border-color,box-shadow] duration-150 placeholder:text-ink-3 hover:border-ink-3 focus:border-green-deep focus:shadow-[0_0_0_3px_var(--green-wash)] focus:outline-none"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>
      <label htmlFor={selectId} className="visually-hidden">
        {m.show}
      </label>
      <select
        id={selectId}
        className="min-h-11 flex-none rounded-full border border-rule-strong bg-white px-4 text-[0.95rem] transition-[border-color,box-shadow] duration-150 hover:border-ink-3 focus:border-green-deep focus:shadow-[0_0_0_3px_var(--green-wash)] focus:outline-none"
        value={filter}
        onChange={(event) => {
          if (isAnnouncementFilter(event.target.value)) onFilterChange(event.target.value)
        }}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {m.filters[option]}
          </option>
        ))}
      </select>
    </div>
  )
}
