// Notifications: what happened that someone should know about, shown in their bell. A school member gets the school ones, a platform admin the platform ones.
// The endpoints that list them and the bells share these shapes.

export type SchoolNotificationType = 'ANNOUNCEMENT' | 'ASSIGNMENT' | 'ASSIGNMENT_MARKED' | 'TEST' | 'TEST_RESULT' | 'INBOX_MESSAGE'

export type PlatformNotificationType = 'ORGANIZATION_REGISTERED' | 'ORGANIZATION_STATUS_CHANGED' | 'ORGANIZATION_TRIAL_ENDING'

export type NotificationType = SchoolNotificationType | PlatformNotificationType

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
