// Notifications: what happened that a member should know about, shown in their bell. The endpoints that list them and the bell share these shapes.

export type NotificationType = 'ANNOUNCEMENT' | 'ASSIGNMENT' | 'ASSIGNMENT_MARKED' | 'TEST' | 'TEST_RESULT' | 'INBOX_MESSAGE' | 'INVOICE_ISSUED' | 'ABSENCE' | 'PLATFORM_MESSAGE' | 'CERTIFICATE_ISSUED'

export type NotificationItem = {
  id: string
  type: NotificationType
  title: string
  body: string
  /** The page it opens, relative to the app */
  link: string
  /** An ISO timestamp in UTC; null while it is unread */
  read_at: string | null
  /** An ISO timestamp in UTC */
  created_at: string
}

export type NotificationList = NotificationItem[]

export type NotificationUnreadCount = {
  count: number
}
