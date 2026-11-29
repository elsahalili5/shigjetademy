import { Bell } from 'lucide-react'
import type { NotificationItem } from '@shigjetademy/shared/notifications'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { usePlatformNotificationSource } from '../hooks/use-platform-notification-source'
import { useSchoolNotificationSource } from '../hooks/use-school-notification-source'
import type { NotificationSource } from '../types'
import { NotificationListSkeleton } from './notification-list-skeleton'
import { NotificationRow } from './notification-row'

interface NotificationPanelProps {
  source: NotificationSource
  onClose: () => void
}

/** What the bell opens: the latest notifications of one category with a way to mark them all read */
export function NotificationPanel({ source, onClose }: NotificationPanelProps) {
  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-rule px-4 py-3">
        <h2 className="font-display text-lg font-bold">Notifications</h2>
        <MarkAllReadButton source={source} />
      </div>
      <NotificationListBody source={source} onClose={onClose} />
    </>
  )
}

interface SchoolNotificationPanelProps {
  organizationId: string
  onClose: () => void
}

export function SchoolNotificationPanel({ organizationId, onClose }: SchoolNotificationPanelProps) {
  const source = useSchoolNotificationSource(organizationId)
  return <NotificationPanel source={source} onClose={onClose} />
}

interface PlatformNotificationPanelProps {
  onClose: () => void
}

export function PlatformNotificationPanel({ onClose }: PlatformNotificationPanelProps) {
  const source = usePlatformNotificationSource()
  return <NotificationPanel source={source} onClose={onClose} />
}

interface MarkAllReadButtonProps {
  source: NotificationSource
}

export function MarkAllReadButton({ source }: MarkAllReadButtonProps) {
  // The count, not the loaded rows: the list holds the latest few, so unread ones can sit beyond it
  const hasUnread = source.unreadCount > 0
  return (
    <button type="button" className="button button--ghost min-h-9 px-3 text-sm" disabled={!hasUnread || source.isMarkingAllRead} onClick={source.onMarkAllRead}>
      Mark all read
    </button>
  )
}

interface NotificationListBodyProps {
  source: NotificationSource
  onClose: () => void
}

export function NotificationListBody({ source, onClose }: NotificationListBodyProps) {
  const { notifications } = source

  const handleOpen = (notification: NotificationItem) => {
    source.onOpen(notification)
    onClose()
  }

  return (
    <div className="max-h-[min(28rem,70vh)] overflow-y-auto">
      <PanelBody notifications={notifications} onOpen={handleOpen} />
    </div>
  )
}

interface PanelBodyProps {
  notifications: NotificationSource['notifications']
  onOpen: (notification: NotificationItem) => void
}

function PanelBody({ notifications, onOpen }: PanelBodyProps) {
  if (notifications.status === 'pending') return <NotificationListSkeleton />
  if (notifications.status === 'error') return <LoadError what="notifications" onRetry={() => void notifications.refetch()} />
  if (notifications.data.length === 0) return <EmptyMessage icon={Bell} title="No notifications yet" text="New announcements, assignments and messages show up here." />
  return (
    <ul aria-label="Notification list">
      {notifications.data.map((notification) => (
        <NotificationRow key={notification.id} notification={notification} now={notifications.dataUpdatedAt} onOpen={onOpen} />
      ))}
    </ul>
  )
}
