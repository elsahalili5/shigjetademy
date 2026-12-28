import { useState } from 'react'
import { Megaphone, X } from 'lucide-react'
import { useMessages } from '#/lib/i18n'
import { usePlatformAnnouncement } from '../hooks/use-platform-announcement'
import { platformAnnouncementMessages } from './platform-announcement.messages'

// The text last dismissed in this browser; a new or changed announcement shows again
const DISMISSED_STORAGE_KEY = 'shigjetademy.dismissed-announcement'

const readDismissed = () => {
  try {
    return window.localStorage.getItem(DISMISSED_STORAGE_KEY)
  } catch {
    return null
  }
}

const storeDismissed = (message: string) => {
  try {
    window.localStorage.setItem(DISMISSED_STORAGE_KEY, message)
  } catch {
    // Without storage it is only hidden until the next visit
  }
}

/** Shigjetademy's notice to every school, as a strip across the top of the dashboard; closing it hides that notice in this browser */
export function PlatformAnnouncement() {
  const m = useMessages(platformAnnouncementMessages)
  const announcement = usePlatformAnnouncement()
  const [dismissed, setDismissed] = useState(readDismissed)
  const message = announcement.data?.message

  if (!message || message === dismissed) return null

  const handleDismiss = () => {
    storeDismissed(message)
    setDismissed(message)
  }

  return (
    <div role="region" aria-label={m.label} className="flex flex-none items-center gap-3 bg-kraft-wash px-4 py-2 text-[0.93rem] text-kraft-ink print:hidden">
      <Megaphone size={17} strokeWidth={2} className="flex-none" aria-hidden="true" />
      <p className="min-w-0 flex-1">{message}</p>
      <button type="button" onClick={handleDismiss} className="grid size-8 flex-none place-items-center rounded-full hover:bg-white/60" aria-label={m.dismiss}>
        <X size={16} strokeWidth={2.2} aria-hidden="true" />
      </button>
    </div>
  )
}
