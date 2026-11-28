import type { QueryClient } from '@tanstack/react-query'
import type { NotificationItem, NotificationList, NotificationUnreadCount } from '@shigjetademy/shared/notifications'
import { notificationQueryKeys } from './query-keys'

type CacheParams = {
  queryClient: QueryClient
  organizationId: string
}

type RecordReadParams = CacheParams & {
  notification: NotificationItem
  /** Whether the bell showed it as unread before the member opened it */
  wasUnread: boolean
}

/** Shows one notification as read in the cached list and takes it off the unread count, so nothing is fetched again */
export const recordNotificationRead = ({ queryClient, organizationId, notification, wasUnread }: RecordReadParams) => {
  queryClient.setQueryData<NotificationList>(notificationQueryKeys.list(organizationId), (notifications) =>
    notifications?.map((item) => (item.id === notification.id ? notification : item)),
  )
  if (!wasUnread) return
  queryClient.setQueryData<NotificationUnreadCount>(notificationQueryKeys.unreadCount(organizationId), (unread) => unread && { count: Math.max(unread.count - 1, 0) })
}

/** Shows every cached notification as read and clears the unread count */
export const recordAllNotificationsRead = ({ queryClient, organizationId }: CacheParams) => {
  const readAt = new Date().toISOString()
  queryClient.setQueryData<NotificationList>(notificationQueryKeys.list(organizationId), (notifications) =>
    notifications?.map((item) => ({ ...item, read_at: item.read_at ?? readAt })),
  )
  queryClient.setQueryData<NotificationUnreadCount>(notificationQueryKeys.unreadCount(organizationId), { count: 0 })
}
