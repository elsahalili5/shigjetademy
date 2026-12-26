import type { MouseEvent } from 'react'
import { useRouter } from '@tanstack/react-router'
import type { NotificationItem } from '@shigjetademy/shared/notifications'
import { formatRelativeTime } from '../utils/format-relative-time'
import { translateNotification } from '../utils/translate-notification'
import { useMessages } from '#/lib/i18n'
import { notificationRowMessages } from './notification-row.messages'

interface NotificationRowProps {
  notification: NotificationItem
  /** The time the list was fetched, which its relative times are measured from */
  now: number
  onOpen: (notification: NotificationItem) => void
}

/** One notification: a link to its page, with an unread dot and bold title while unread */
export function NotificationRow({ notification, now, onOpen }: NotificationRowProps) {
  const m = useMessages(notificationRowMessages)
  const router = useRouter()
  const isUnread = !notification.read_at
  const text = translateNotification(notification)

  // A plain click stays in the app; a modified one (new tab, download) is left to the browser
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onOpen(notification)
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    router.history.push(notification.link)
  }

  return (
    <li className="border-b border-rule last:border-b-0">
      <a
        href={notification.link}
        className={`flex gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-green ${isUnread ? 'bg-green-wash' : 'bg-white'} hover:bg-mist`}
        onClick={handleClick}
      >
        <span className={`mt-1.5 size-2 flex-none rounded-full ${isUnread ? 'bg-green-deep' : 'border border-rule-strong'}`} aria-hidden="true" />
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className={`text-ink ${isUnread ? 'font-bold' : 'font-medium'}`}>
            {isUnread ? <span className="sr-only">{m.unread} </span> : null}
            {text.title}
          </span>
          <span className="line-clamp-2 text-ink-2">{text.body}</span>
          <time className="text-sm text-ink-3" dateTime={notification.created_at}>
            {formatRelativeTime({ iso: notification.created_at, now })}
          </time>
        </span>
      </a>
    </li>
  )
}
