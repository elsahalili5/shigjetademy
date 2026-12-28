import { defineMessages } from '#/lib/i18n'

export const announcementFiltersMessages = defineMessages({
  en: {
    search: 'Search announcements',
    searchPlaceholder: 'Search by title or author',
    show: 'Show',
    filters: { ALL: 'All', UNREAD: 'Unread', PUBLISHED: 'Published', SCHEDULED: 'Scheduled', DRAFT: 'Drafts', ARCHIVED: 'Archived' },
  },
  sq: {
    search: 'Kërkoni njoftimet',
    searchPlaceholder: 'Kërkoni sipas titullit ose autorit',
    show: 'Shfaq',
    filters: { ALL: 'Të gjitha', UNREAD: 'Të palexuara', PUBLISHED: 'Të publikuara', SCHEDULED: 'Të planifikuara', DRAFT: 'Drafte', ARCHIVED: 'Të arkivuara' },
  },
})
