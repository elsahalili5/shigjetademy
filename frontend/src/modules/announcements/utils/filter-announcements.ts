import type { AnnouncementSummary } from '@shigjetademy/shared/announcements'

/** What the list can be narrowed to: everyone has all and unread; the people who write announcements also pick a status */
export const ANNOUNCEMENT_FILTERS = ['ALL', 'UNREAD', 'PUBLISHED', 'SCHEDULED', 'DRAFT', 'ARCHIVED'] as const

export type AnnouncementFilter = (typeof ANNOUNCEMENT_FILTERS)[number]

/** The filters a reader who doesn't write announcements is offered */
export const READER_FILTERS = ['ALL', 'UNREAD'] as const satisfies readonly AnnouncementFilter[]

type FilterAnnouncementsParams = {
  announcements: AnnouncementSummary[]
  filter: AnnouncementFilter
  /** Matched against the title and the author's name, ignoring case */
  search: string
}

const matchesFilter = ({ announcement, filter }: { announcement: AnnouncementSummary; filter: AnnouncementFilter }) => {
  switch (filter) {
    case 'ALL':
      return true
    case 'UNREAD':
      return announcement.is_unread
    case 'PUBLISHED':
    case 'SCHEDULED':
    case 'DRAFT':
    case 'ARCHIVED':
      return announcement.status === filter
    default: {
      const unknown: never = filter
      throw new Error(`Unknown announcement filter: ${String(unknown)}`)
    }
  }
}

/** The announcements that pass the picked filter and contain the search text, in the order they came */
export const filterAnnouncements = ({ announcements, filter, search }: FilterAnnouncementsParams) => {
  const needle = search.trim().toLocaleLowerCase()
  return announcements.filter((announcement) => {
    if (!matchesFilter({ announcement, filter })) return false
    if (!needle) return true
    const author = `${announcement.author.first_name} ${announcement.author.last_name}`
    return `${announcement.title} ${author}`.toLocaleLowerCase().includes(needle)
  })
}
