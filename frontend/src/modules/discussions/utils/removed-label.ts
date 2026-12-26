import { localized } from '#/lib/i18n'
import type { DiscussionRemover } from '@shigjetademy/shared/discussions'

/** What stands in place of a removed topic's or reply's words */
const REMOVED_LABELS = localized({
  en: { moderator: 'Removed by a moderator', author: 'Removed by the author' },
  sq: { moderator: 'U hoq nga një moderator', author: 'U hoq nga autori' },
})

export const getRemovedLabel = (removedBy: DiscussionRemover | null) => (removedBy === 'MODERATOR' ? REMOVED_LABELS.moderator : REMOVED_LABELS.author)
