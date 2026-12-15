import type { StudentDocument } from '@shigjetademy/shared/student-documents'
import { useFormatDay } from '#/lib/use-format-date'

const BADGE_CLASS = 'inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-[0.85rem] font-semibold whitespace-nowrap'

interface ExpiryBadgeProps {
  document: StudentDocument
}

/** Expired in coral, expiring soon in sand, a later expiry quietly; nothing without one */
export function ExpiryBadge({ document }: ExpiryBadgeProps) {
  const formatDay = useFormatDay()
  if (!document.expires_on) return null
  const day = formatDay(document.expires_on)
  switch (document.expiry) {
    case 'EXPIRED':
      return <span className={`${BADGE_CLASS} bg-coral-wash text-coral-deep`}>Expired {day}</span>
    case 'EXPIRES_SOON':
      return <span className={`${BADGE_CLASS} bg-kraft-wash text-kraft-ink`}>Expires soon · {day}</span>
    case 'VALID':
    case 'NONE':
      return <span className={`${BADGE_CLASS} bg-mist text-ink-2`}>Expires {day}</span>
    default: {
      const unhandled: never = document.expiry
      return unhandled
    }
  }
}
