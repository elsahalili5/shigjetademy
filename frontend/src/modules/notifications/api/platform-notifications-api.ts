import { apiClient } from '#/api/client'
import type { NotificationItem, NotificationList, NotificationUnreadCount } from '@shigjetademy/shared/notifications'

const PLATFORM_NOTIFICATIONS_PATH = '/platform/notifications'

export const platformNotificationsApi = {
  list: () => apiClient.get<NotificationList>(PLATFORM_NOTIFICATIONS_PATH),
  getUnreadCount: () => apiClient.get<NotificationUnreadCount>(`${PLATFORM_NOTIFICATIONS_PATH}/unread-count`),
  markRead: (notificationId: string) => apiClient.patch<NotificationItem>(`${PLATFORM_NOTIFICATIONS_PATH}/${notificationId}/read`),
  markAllRead: () => apiClient.patch<void>(`${PLATFORM_NOTIFICATIONS_PATH}/read-all`),
}
