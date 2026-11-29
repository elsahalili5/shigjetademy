import { useEffect, useId, useRef, useState } from 'react'
import type { FocusEvent, KeyboardEvent, ReactNode, Ref } from 'react'
import { Bell } from 'lucide-react'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { useAuth } from '#/modules/auth/hooks/use-auth'
import { isPlatformAdmin } from '#/modules/auth/utils/session-user'
import { useNotificationUnreadCount } from '../hooks/use-notification-unread-count'
import { usePlatformNotificationUnreadCount } from '../hooks/use-platform-notification-unread-count'
import { formatBadge } from '../utils/format-badge'
import { PlatformNotificationPanel, SchoolNotificationPanel } from './notification-panel'
import { NotificationTabbedPanel } from './notification-tabbed-panel'

const BELL_BUTTON_CLASS =
  'group relative grid size-11 flex-none place-items-center rounded-full border border-rule bg-white text-green-deep shadow-[0_1px_2px_rgba(22,34,46,0.05),0_10px_24px_-14px_rgba(22,34,46,0.3)] transition-[background-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-px hover:bg-green-wash hover:shadow-[0_1px_2px_rgba(22,34,46,0.06),0_14px_28px_-14px_rgba(22,34,46,0.4)] active:translate-y-0 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green'

/** The notifications bell in the top-right of a page header; it opens the latest notifications of the school, the platform, or both */
export function NotificationBell() {
  const auth = useAuth()
  const membership = useActiveMembership()
  const isAdmin = auth.user ? isPlatformAdmin(auth.user) : false
  if (membership && isAdmin) return <CombinedNotificationBell organizationId={membership.organization.id} />
  if (membership) return <SchoolNotificationBell organizationId={membership.organization.id} />
  if (isAdmin) return <PlatformNotificationBell />
  return <BellButton unreadCount={0} isOpen={false} />
}

interface SchoolNotificationBellProps {
  organizationId: string
}

function SchoolNotificationBell({ organizationId }: SchoolNotificationBellProps) {
  const unread = useNotificationUnreadCount(organizationId)
  return <BellPopover unreadCount={unread.data?.count ?? 0}>{(onClose) => <SchoolNotificationPanel organizationId={organizationId} onClose={onClose} />}</BellPopover>
}

function PlatformNotificationBell() {
  const unread = usePlatformNotificationUnreadCount()
  return <BellPopover unreadCount={unread.data?.count ?? 0}>{(onClose) => <PlatformNotificationPanel onClose={onClose} />}</BellPopover>
}

function CombinedNotificationBell({ organizationId }: SchoolNotificationBellProps) {
  const schoolUnread = useNotificationUnreadCount(organizationId)
  const platformUnread = usePlatformNotificationUnreadCount()
  const unreadCount = (schoolUnread.data?.count ?? 0) + (platformUnread.data?.count ?? 0)
  return <BellPopover unreadCount={unreadCount}>{(onClose) => <NotificationTabbedPanel organizationId={organizationId} onClose={onClose} />}</BellPopover>
}

interface BellPopoverProps {
  unreadCount: number
  children: (onClose: () => void) => ReactNode
}

function BellPopover({ unreadCount, children }: BellPopoverProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  // A press anywhere outside the bell closes the list; blur can't be trusted, as Safari doesn't focus buttons on click
  useEffect(() => {
    if (!isOpen) return
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && containerRef.current?.contains(event.target)) return
      setIsOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [isOpen])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || !isOpen) return
    setIsOpen(false)
    buttonRef.current?.focus()
  }

  // Tabbing out of the list closes it
  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) setIsOpen(false)
  }

  return (
    <div ref={containerRef} className="relative" onKeyDown={handleKeyDown} onBlur={handleBlur}>
      <BellButton buttonRef={buttonRef} unreadCount={unreadCount} isOpen={isOpen} panelId={panelId} onToggle={() => setIsOpen((current) => !current)} />
      {isOpen ? (
        <div
          id={panelId}
          role="dialog"
          aria-label="Notifications"
          className="absolute top-full right-0 z-30 mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-rule bg-white shadow-lg"
        >
          {children(() => setIsOpen(false))}
        </div>
      ) : null}
    </div>
  )
}

interface BellButtonProps {
  unreadCount: number
  isOpen: boolean
  panelId?: string
  buttonRef?: Ref<HTMLButtonElement>
  onToggle?: () => void
}

function BellButton({ unreadCount, isOpen, panelId, buttonRef, onToggle }: BellButtonProps) {
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      aria-controls={isOpen ? panelId : undefined}
      className={BELL_BUTTON_CLASS}
      onClick={onToggle}
    >
      <Bell className="transition-transform duration-300 ease-out group-hover:-rotate-12" size={20} strokeWidth={1.8} aria-hidden="true" />
      {unreadCount > 0 ? (
        <span className="absolute -top-1 -right-1 min-w-5 rounded-full bg-green px-1.5 py-px text-center text-[0.75rem] leading-snug font-bold text-navy" aria-hidden="true">
          {formatBadge(unreadCount)}
        </span>
      ) : null}
    </button>
  )
}
