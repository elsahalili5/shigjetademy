import type { CalendarFeedLink } from '@shigjetademy/shared/calendar-feed'
import { apiClient } from '#/api/client'

const linkPath = (organizationId: string) => `/organizations/${organizationId}/me/calendar-feed`

export const calendarFeedApi = {
  getLink: (organizationId: string) => apiClient.get<CalendarFeedLink>(linkPath(organizationId)),
  /** Creates the link, or replaces it so the old one stops working */
  resetLink: (organizationId: string) => apiClient.post<CalendarFeedLink>(linkPath(organizationId)),
}
