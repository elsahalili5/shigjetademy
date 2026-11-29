import { showErrorToast } from '#/lib/error-toast'
import type { NotificationSource } from '../types'
import { useMarkAllNotificationsRead } from './use-mark-all-notifications-read'
import { useMarkNotificationRead } from './use-mark-notification-read'
import { useNotificationUnreadCount } from './use-notification-unread-count'
import { useNotifications } from './use-notifications'

/** The active school's notifications, count and actions in the shape the panel shows */
export function useSchoolNotificationSource(organizationId: string): NotificationSource {
  const notifications = useNotifications(organizationId)
  const unread = useNotificationUnreadCount(organizationId)
  const markRead = useMarkNotificationRead(organizationId)
  const markAllRead = useMarkAllNotificationsRead(organizationId)
  return {
    notifications,
    unreadCount: unread.data?.count ?? 0,
    isMarkingAllRead: markAllRead.isPending,
    onOpen: (notification) => markRead.mutate(notification),
    onMarkAllRead: () => markAllRead.mutate(undefined, { onError: showErrorToast }),
  }
}
