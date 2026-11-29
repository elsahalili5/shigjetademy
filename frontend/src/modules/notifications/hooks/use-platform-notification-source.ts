import { showErrorToast } from '#/lib/error-toast'
import type { NotificationSource } from '../types'
import { useMarkAllPlatformNotificationsRead } from './use-mark-all-platform-notifications-read'
import { useMarkPlatformNotificationRead } from './use-mark-platform-notification-read'
import { usePlatformNotificationUnreadCount } from './use-platform-notification-unread-count'
import { usePlatformNotifications } from './use-platform-notifications'

/** The platform admin's notifications, count and actions in the shape the panel shows */
export function usePlatformNotificationSource(): NotificationSource {
  const notifications = usePlatformNotifications()
  const unread = usePlatformNotificationUnreadCount()
  const markRead = useMarkPlatformNotificationRead()
  const markAllRead = useMarkAllPlatformNotificationsRead()
  return {
    notifications,
    unreadCount: unread.data?.count ?? 0,
    isMarkingAllRead: markAllRead.isPending,
    onOpen: (notification) => markRead.mutate(notification),
    onMarkAllRead: () => markAllRead.mutate(undefined, { onError: showErrorToast }),
  }
}
