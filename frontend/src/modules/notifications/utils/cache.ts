import type { QueryClient, QueryKey } from '@tanstack/react-query'
import type { NotificationItem, NotificationList, NotificationUnreadCount } from '@shigjetademy/shared/notifications'
import { notificationQueryKeys, platformNotificationQueryKeys } from './query-keys'

type CacheParams = {
  queryClient: QueryClient
  organizationId: string
}

type RecordReadParams = CacheParams & {
  notification: NotificationItem
  /** Whether the bell showed it as unread before the member opened it */
  wasUnread: boolean
}

type PlatformCacheParams = Pick<CacheParams, 'queryClient'>

type PlatformRecordReadParams = PlatformCacheParams & Pick<RecordReadParams, 'notification' | 'wasUnread'>

type CategoryKeys = {
  list: QueryKey
  unreadCount: QueryKey
}

type CategoryReadParams = Pick<RecordReadParams, 'queryClient' | 'notification' | 'wasUnread'> & {
  keys: CategoryKeys
}

type CategoryAllReadParams = Pick<CacheParams, 'queryClient'> & {
  keys: CategoryKeys
}

const recordRead = ({ queryClient, keys, notification, wasUnread }: CategoryReadParams) => {
  queryClient.setQueryData<NotificationList>(keys.list, (notifications) => notifications?.map((item) => (item.id === notification.id ? notification : item)))
  if (!wasUnread) return
  queryClient.setQueryData<NotificationUnreadCount>(keys.unreadCount, (unread) => unread && { count: Math.max(unread.count - 1, 0) })
}

const recordAllRead = ({ queryClient, keys }: CategoryAllReadParams) => {
  const readAt = new Date().toISOString()
  queryClient.setQueryData<NotificationList>(keys.list, (notifications) => notifications?.map((item) => ({ ...item, read_at: item.read_at ?? readAt })))
  queryClient.setQueryData<NotificationUnreadCount>(keys.unreadCount, { count: 0 })
}

const getSchoolKeys = (organizationId: string): CategoryKeys => ({
  list: notificationQueryKeys.list(organizationId),
  unreadCount: notificationQueryKeys.unreadCount(organizationId),
})

/** Shows one notification as read in the cached list and takes it off the unread count, so nothing is fetched again */
export const recordNotificationRead = ({ organizationId, ...params }: RecordReadParams) => recordRead({ ...params, keys: getSchoolKeys(organizationId) })

/** Shows every cached notification as read and clears the unread count */
export const recordAllNotificationsRead = ({ queryClient, organizationId }: CacheParams) => recordAllRead({ queryClient, keys: getSchoolKeys(organizationId) })

/** The same for the platform admin's notifications; the schools' caches stay as they are */
export const recordPlatformNotificationRead = (params: PlatformRecordReadParams) => recordRead({ ...params, keys: platformNotificationQueryKeys })

export const recordAllPlatformNotificationsRead = ({ queryClient }: PlatformCacheParams) => recordAllRead({ queryClient, keys: platformNotificationQueryKeys })
