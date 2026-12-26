import { MessagesSquare } from 'lucide-react'
import type { DiscussionTopicSummary } from '@shigjetademy/shared/discussions'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { fullName } from '#/lib/full-name'
import { useFormatDateTime } from '#/lib/use-format-date'
import { getSpaceLabel } from '#/lib/space'
import { TopicChips } from './discussion-chips'
import { useMessages, localized } from '#/lib/i18n'
import { discussionListMessages } from './discussion-list.messages'

const LIST_COPY = localized({
  en: { removedTopic: 'Removed topic', replies: (count: number) => (count === 1 ? '1 reply' : `${count} replies`) },
  sq: { removedTopic: 'Temë e hequr', replies: (count: number) => (count === 1 ? '1 përgjigje' : `${count} përgjigje`) },
})

const getTopicTitle = (topic: DiscussionTopicSummary) => (topic.status === 'REMOVED' ? LIST_COPY.removedTopic : topic.title)

interface DiscussionListProps {
  status: 'pending' | 'error' | 'success'
  topics?: DiscussionTopicSummary[]
  /** The member is in no group or course, so there is nothing to show or post */
  hasNoSpaces: boolean
  /** A space is chosen in the filter, so an empty list says so */
  isFiltered: boolean
  selectedId: string | null
  onSelect: (topicId: string) => void
  onRetry: () => void
}

/** The topics of the chosen space or of all of them, pinned first and then the latest activity; unread ones carry a dot */
export function DiscussionList({ status, topics, hasNoSpaces, isFiltered, selectedId, onSelect, onRetry }: DiscussionListProps) {
  const m = useMessages(discussionListMessages)
  const formatDateTime = useFormatDateTime()

  if (status === 'error') return <LoadError what="topics" onRetry={onRetry} />
  if (!topics) return <SkeletonRows />
  if (topics.length === 0 && hasNoSpaces) return <EmptyMessage icon={MessagesSquare} title={m.youAreNotIn} text={m.discussionsOpenForThe} />
  if (topics.length === 0) {
    return isFiltered ? (
      <EmptyMessage icon={MessagesSquare} title={m.noTopicsHereYet} text={m.startOneWithNew} />
    ) : (
      <EmptyMessage icon={MessagesSquare} title={m.noTopicsYet} text={m.startAConversationWith} />
    )
  }
  return (
    <ul aria-label={m.topics}>
      {topics.map((topic) => {
        const isSelected = topic.id === selectedId
        const isRemoved = topic.status === 'REMOVED'
        return (
          <li key={topic.id} className="border-b border-rule last:border-b-0">
            <button
              type="button"
              aria-current={isSelected ? 'true' : undefined}
              className={`grid w-full grid-cols-[minmax(0,1fr)] gap-1 px-5 py-3.5 text-left transition-colors duration-150 hover:bg-mist ${isSelected ? 'bg-green-wash' : ''}`}
              onClick={() => onSelect(topic.id)}
            >
              <span className="flex items-center justify-between gap-3">
                <span className={`flex min-w-0 items-center gap-2 ${topic.is_unread ? 'font-bold' : 'font-semibold'}`}>
                  {topic.is_unread ? <span className="size-2 flex-none rounded-full bg-green-deep" role="img" aria-label={m.unread} /> : null}
                  <span className={`truncate ${isRemoved ? 'font-normal text-ink-3 italic' : ''}`} title={getTopicTitle(topic)}>
                    {getTopicTitle(topic)}
                  </span>
                </span>
                <span className="flex flex-none items-center gap-1.5">
                  <TopicChips isPinned={topic.is_pinned} isLocked={topic.is_locked} isSpaceArchived={topic.is_space_archived} />
                </span>
              </span>
              <span className="truncate text-[0.82rem] text-ink-3" title={`${getSpaceLabel(topic.space)} · ${fullName(topic.author)}`}>
                {getSpaceLabel(topic.space)} · {fullName(topic.author)}
              </span>
              <span className="flex flex-wrap gap-x-2 text-[0.82rem] text-ink-3">
                <span>{LIST_COPY.replies(topic.reply_count)}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={topic.last_activity_at}>{formatDateTime(topic.last_activity_at)}</time>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
