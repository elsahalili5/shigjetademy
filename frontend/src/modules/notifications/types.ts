import type { UseQueryResult } from '@tanstack/react-query'
import type { NotificationItem, NotificationList } from '@shigjetademy/shared/notifications'

/** One category of notifications (a school's or the platform's) as the panel shows it */
export type NotificationSource = {
  notifications: UseQueryResult<NotificationList>
  unreadCount: number
  isMarkingAllRead: boolean
  onOpen: (notification: NotificationItem) => void
  onMarkAllRead: () => void
}
