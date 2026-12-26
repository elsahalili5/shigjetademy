import { useMessages } from '#/lib/i18n'
import { notificationListSkeletonMessages } from './notification-list-skeleton.messages'
const SKELETON_ROWS = 3

/** Placeholder rows shaped like the notification list while it loads */
export function NotificationListSkeleton() {
  const m = useMessages(notificationListSkeletonMessages)
  return (
    <ul aria-busy="true" aria-label={m.loadingNotifications}>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <li key={index} className="flex gap-3 border-b border-rule px-4 py-3 last:border-b-0" aria-hidden="true">
          <span className="mt-1.5 size-2 flex-none animate-pulse rounded-full bg-mist" />
          <span className="grid flex-1 gap-1.5">
            <span className="h-3.5 w-3/5 animate-pulse rounded bg-mist" />
            <span className="h-3 w-full animate-pulse rounded bg-mist" />
            <span className="h-3 w-16 animate-pulse rounded bg-mist" />
          </span>
        </li>
      ))}
    </ul>
  )
}
