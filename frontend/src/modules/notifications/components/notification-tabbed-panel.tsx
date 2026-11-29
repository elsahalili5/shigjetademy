import { useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { usePlatformNotificationSource } from '../hooks/use-platform-notification-source'
import { useSchoolNotificationSource } from '../hooks/use-school-notification-source'
import type { NotificationSource } from '../types'
import { formatBadge } from '../utils/format-badge'
import { MarkAllReadButton, NotificationListBody } from './notification-panel'

const TABS = ['school', 'platform'] as const

type NotificationTab = (typeof TABS)[number]

const TAB_LABELS: Record<NotificationTab, string> = { school: 'School', platform: 'Platform' }

interface NotificationTabbedPanelProps {
  organizationId: string
  onClose: () => void
}

/** The bell of a platform admin who also belongs to a school: one list per category, switched by tabs */
export function NotificationTabbedPanel({ organizationId, onClose }: NotificationTabbedPanelProps) {
  const sources: Record<NotificationTab, NotificationSource> = {
    school: useSchoolNotificationSource(organizationId),
    platform: usePlatformNotificationSource(),
  }
  // Opens on the category with unread items, the school's first when both or neither have
  const [selectedTab, setSelectedTab] = useState<NotificationTab>(() => (sources.school.unreadCount === 0 && sources.platform.unreadCount > 0 ? 'platform' : 'school'))
  const tabRefs = useRef<Partial<Record<NotificationTab, HTMLButtonElement | null>>>({})
  const idPrefix = useId()

  const selectTab = (tab: NotificationTab) => {
    setSelectedTab(tab)
    tabRefs.current[tab]?.focus()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = TABS.indexOf(selectedTab)
    if (event.key === 'ArrowRight') selectTab(TABS[(index + 1) % TABS.length])
    else if (event.key === 'ArrowLeft') selectTab(TABS[(index - 1 + TABS.length) % TABS.length])
    else if (event.key === 'Home') selectTab(TABS[0])
    else if (event.key === 'End') selectTab(TABS[TABS.length - 1])
    else return
    event.preventDefault()
  }

  return (
    <>
      <div className="border-b border-rule px-4 pt-3">
        <h2 className="font-display text-lg font-bold">Notifications</h2>
        <div role="tablist" aria-label="Notification categories" className="mt-2 flex gap-4" onKeyDown={handleKeyDown}>
          {TABS.map((tab) => (
            <NotificationTabButton
              key={tab}
              id={`${idPrefix}-${tab}-tab`}
              panelId={`${idPrefix}-${tab}-panel`}
              buttonRef={(element) => {
                tabRefs.current[tab] = element
              }}
              label={TAB_LABELS[tab]}
              unreadCount={sources[tab].unreadCount}
              isSelected={tab === selectedTab}
              onSelect={() => setSelectedTab(tab)}
            />
          ))}
        </div>
      </div>
      {/* Both stay mounted so switching tabs shows what is cached instead of loading again */}
      {TABS.map((tab) => (
        <div key={tab} role="tabpanel" id={`${idPrefix}-${tab}-panel`} aria-labelledby={`${idPrefix}-${tab}-tab`} hidden={tab !== selectedTab}>
          <div className="flex justify-end border-b border-rule px-4 py-2">
            <MarkAllReadButton source={sources[tab]} />
          </div>
          <NotificationListBody source={sources[tab]} onClose={onClose} />
        </div>
      ))}
    </>
  )
}

interface NotificationTabButtonProps {
  id: string
  panelId: string
  label: string
  unreadCount: number
  isSelected: boolean
  buttonRef: (element: HTMLButtonElement | null) => void
  onSelect: () => void
}

function NotificationTabButton({ id, panelId, label, unreadCount, isSelected, buttonRef, onSelect }: NotificationTabButtonProps) {
  return (
    <button
      ref={buttonRef}
      type="button"
      role="tab"
      id={id}
      aria-controls={panelId}
      aria-selected={isSelected}
      aria-label={unreadCount > 0 ? `${label}, ${unreadCount} unread` : label}
      tabIndex={isSelected ? 0 : -1}
      className={`-mb-px flex items-center gap-2 border-b-2 px-1 pb-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green ${isSelected ? 'border-green-deep text-ink' : 'border-transparent text-ink-2 hover:text-ink'}`}
      onClick={onSelect}
    >
      {label}
      {unreadCount > 0 ? (
        <span className="min-w-5 rounded-full bg-green px-1.5 py-px text-center text-[0.75rem] leading-snug font-bold text-navy" aria-hidden="true">
          {formatBadge(unreadCount)}
        </span>
      ) : null}
    </button>
  )
}
