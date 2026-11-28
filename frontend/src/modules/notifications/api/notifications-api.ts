import { apiClient } from '#/api/client'
import type { NotificationItem, NotificationList, NotificationUnreadCount } from '@shigjetademy/shared/notifications'

type NotificationParams = {
  organizationId: string
  notificationId: string
}

const notificationsPath = (organizationId: string) => `/organizations/${organizationId}/notifications`

export const notificationsApi = {
  list: (organizationId: string) => apiClient.get<NotificationList>(notificationsPath(organizationId)),
  getUnreadCount: (organizationId: string) => apiClient.get<NotificationUnreadCount>(`${notificationsPath(organizationId)}/unread-count`),
  markRead: ({ organizationId, notificationId }: NotificationParams) => apiClient.patch<NotificationItem>(`${notificationsPath(organizationId)}/${notificationId}/read`),
  markAllRead: (organizationId: string) => apiClient.patch<void>(`${notificationsPath(organizationId)}/read-all`),
}
