import { Bell } from 'lucide-react'
import type { NotificationItem } from '@shigjetademy/shared/notifications'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { showErrorToast } from '#/lib/error-toast'
import { useMarkAllNotificationsRead } from '../hooks/use-mark-all-notifications-read'
import { useMarkNotificationRead } from '../hooks/use-mark-notification-read'
import { useNotificationUnreadCount } from '../hooks/use-notification-unread-count'
import { useNotifications } from '../hooks/use-notifications'
import { NotificationRow } from './notification-row'
import { NotificationListSkeleton } from './notification-list-skeleton'
import { useMessages } from '#/lib/i18n'
import { notificationPanelMessages } from './notification-panel.messages'

interface NotificationPanelProps {
  organizationId: string
  onClose: () => void
}

/** What the bell opens: the latest notifications with a way to mark them all read */
export function NotificationPanel({ organizationId, onClose }: NotificationPanelProps) {
  const m = useMessages(notificationPanelMessages)
  const notifications = useNotifications(organizationId)
  const markRead = useMarkNotificationRead(organizationId)
  const markAllRead = useMarkAllNotificationsRead(organizationId)
  const unreadCount = useNotificationUnreadCount(organizationId)
  // The count, not the loaded rows: the list holds the latest few, so unread ones can sit beyond it
  const hasUnread = (unreadCount.data?.count ?? 0) > 0

  const handleOpen = (notification: NotificationItem) => {
    markRead.mutate(notification)
    onClose()
  }

  const handleMarkAllRead = () => markAllRead.mutate(undefined, { onError: showErrorToast })

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-rule px-4 py-3">
        <h2 className="font-display text-lg font-bold">{m.notifications}</h2>
        <button type="button" className="button button--ghost min-h-9 px-3 text-sm" disabled={!hasUnread || markAllRead.isPending} onClick={handleMarkAllRead}>
          {m.markAllRead}
        </button>
      </div>
      <div className="max-h-[min(28rem,70vh)] overflow-y-auto">
        <PanelBody notifications={notifications} onOpen={handleOpen} />
      </div>
    </>
  )
}

interface PanelBodyProps {
  notifications: ReturnType<typeof useNotifications>
  onOpen: (notification: NotificationItem) => void
}

function PanelBody({ notifications, onOpen }: PanelBodyProps) {
  const m = useMessages(notificationPanelMessages)
  if (notifications.status === 'pending') return <NotificationListSkeleton />
  if (notifications.status === 'error') return <LoadError what="notifications" onRetry={() => void notifications.refetch()} />
  if (notifications.data.length === 0) return <EmptyMessage icon={Bell} title={m.noNotificationsYet} text={m.newAnnouncementsAssignmentsAnd} />
  return (
    <ul aria-label={m.notificationList}>
      {notifications.data.map((notification) => (
        <NotificationRow key={notification.id} notification={notification} now={notifications.dataUpdatedAt} onOpen={onOpen} />
      ))}
    </ul>
  )
}
