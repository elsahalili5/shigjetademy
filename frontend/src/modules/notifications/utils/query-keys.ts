export const notificationQueryKeys = {
  list: (organizationId: string) => ['organizations', organizationId, 'notifications', 'list'] as const,
  unreadCount: (organizationId: string) => ['organizations', organizationId, 'notifications', 'unread-count'] as const,
}

/** The platform admin's own notifications; a root apart from the schools' so neither cache touches the other */
export const platformNotificationQueryKeys = {
  list: ['notifications', 'platform', 'list'] as const,
  unreadCount: ['notifications', 'platform', 'unread-count'] as const,
}

/** How often the bell asks for new notifications; TanStack Query pauses it while the tab is hidden (refetchIntervalInBackground is false) */
export const NOTIFICATION_POLL_INTERVAL_MS = 60_000
