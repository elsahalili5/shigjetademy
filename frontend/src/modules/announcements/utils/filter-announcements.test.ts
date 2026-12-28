import { describe, expect, it } from 'vitest'
import type { AnnouncementSummary } from '@shigjetademy/shared/announcements'
import { filterAnnouncements } from './filter-announcements'

const announcement = (overrides: Partial<AnnouncementSummary>): AnnouncementSummary => ({
  id: 'a-1',
  title: 'Winter break dates',
  audience_kind: 'SCHOOL',
  audience_role: null,
  course: null,
  group: null,
  author: { membership_id: 'm-1', first_name: 'Besa', last_name: 'Kelmendi' },
  status: 'PUBLISHED',
  publish_at: '2026-12-17T10:00:00.000Z',
  edited_at: null,
  is_unread: false,
  can_manage: true,
  ...overrides,
})

const LIST = [
  announcement({ id: 'winter' }),
  announcement({ id: 'reader', title: 'Bring your reader on Monday', author: { membership_id: 'm-2', first_name: 'Arben', last_name: 'Hoxha' }, is_unread: true }),
  announcement({ id: 'draft', title: 'Parents’ evening', status: 'DRAFT', publish_at: null }),
]

const ids = (list: AnnouncementSummary[]) => list.map((item) => item.id)

describe('filtering announcements', () => {
  it('keeps everything with no filter and no search', () => {
    expect(ids(filterAnnouncements({ announcements: LIST, filter: 'ALL', search: '' }))).toEqual(['winter', 'reader', 'draft'])
  })

  it('narrows to unread ones, or to one status', () => {
    expect(ids(filterAnnouncements({ announcements: LIST, filter: 'UNREAD', search: '' }))).toEqual(['reader'])
    expect(ids(filterAnnouncements({ announcements: LIST, filter: 'DRAFT', search: '' }))).toEqual(['draft'])
  })

  it('finds by title or author, ignoring case and spaces around the search', () => {
    expect(ids(filterAnnouncements({ announcements: LIST, filter: 'ALL', search: '  WINTER ' }))).toEqual(['winter'])
    expect(ids(filterAnnouncements({ announcements: LIST, filter: 'ALL', search: 'hoxha' }))).toEqual(['reader'])
    expect(ids(filterAnnouncements({ announcements: LIST, filter: 'PUBLISHED', search: 'evening' }))).toEqual([])
  })
})
