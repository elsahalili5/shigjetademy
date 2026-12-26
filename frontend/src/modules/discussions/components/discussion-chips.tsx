import { Lock, Pin } from 'lucide-react'
import { useMessages, localized } from '#/lib/i18n'
import { discussionChipsMessages } from './discussion-chips.messages'

const CHIP_CLASS = 'inline-flex flex-none items-center gap-1 rounded-full bg-mist px-2 py-0.5 text-[0.78rem] font-semibold text-ink-2'

/** A topic a moderator pinned to the top of the list */
export function PinnedChip() {
  const m = useMessages(discussionChipsMessages)
  return (
    <span className={CHIP_CLASS}>
      <Pin size={12} strokeWidth={2.2} aria-hidden="true" />
      {m.pinned}
    </span>
  )
}

/** A topic that takes no new replies: locked by a moderator, or in an archived group or course */
const LOCK_LABELS = localized({ en: { Locked: 'Locked', Archived: 'Archived' }, sq: { Locked: 'I kyçur', Archived: 'Arkivuar' } })

export function LockedChip({ label }: { label: 'Locked' | 'Archived' }) {
  return (
    <span className={CHIP_CLASS}>
      <Lock size={12} strokeWidth={2.2} aria-hidden="true" />
      {LOCK_LABELS[label]}
    </span>
  )
}

const getLockLabel = ({ isLocked, isSpaceArchived }: Pick<TopicChipsProps, 'isLocked' | 'isSpaceArchived'>) => {
  if (isSpaceArchived) return 'Archived'
  return isLocked ? 'Locked' : null
}

interface TopicChipsProps {
  isPinned: boolean
  isLocked: boolean
  isSpaceArchived: boolean
}

/** What sets a topic apart: pinned, and locked or in an archived space (which says more than locked) */
export function TopicChips({ isPinned, isLocked, isSpaceArchived }: TopicChipsProps) {
  const lockLabel = getLockLabel({ isLocked, isSpaceArchived })
  return (
    <>
      {isPinned ? <PinnedChip /> : null}
      {lockLabel ? <LockedChip label={lockLabel} /> : null}
    </>
  )
}
