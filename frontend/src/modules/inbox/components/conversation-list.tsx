import { Inbox } from 'lucide-react'
import type { InboxConversationSummary, InboxMessage } from '@shigjetademy/shared/inbox'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { fullName } from '#/lib/full-name'
import { useFormatDateTime } from '#/lib/use-format-date'
import { ROLE_LABELS } from '#/modules/auth/utils/role-labels'
import { REMOVED_MESSAGE } from '../utils/removed-message-label'
import { localized, useMessages } from '#/lib/i18n'
import { conversationListMessages } from './conversation-list.messages'

interface ConversationListProps {
  status: 'pending' | 'error' | 'success'
  conversations?: InboxConversationSummary[]
  selectedId: string | null
  onSelect: (conversationId: string) => void
  onRetry: () => void
}

type GetPreviewParams = {
  lastMessage: InboxMessage | null
  otherMembershipId: string
}

/** The last message under a conversation's name: the member's own start with "You:", and a removed one shows only that it was removed */
const getPreview = ({ lastMessage, otherMembershipId }: GetPreviewParams) => {
  if (!lastMessage) return ''
  if (lastMessage.status === 'REMOVED') return REMOVED_MESSAGE.label
  return `${lastMessage.sender_membership_id === otherMembershipId ? '' : PREVIEW_COPY.you}${lastMessage.body}`
}

const PREVIEW_COPY = localized({ en: { you: 'You: ' }, sq: { you: 'Ju: ' } })

/** The member's conversations, newest first; the unread ones carry a dot and their count */
export function ConversationList({ status, conversations, selectedId, onSelect, onRetry }: ConversationListProps) {
  const m = useMessages(conversationListMessages)
  const formatDateTime = useFormatDateTime()

  if (status === 'error') return <LoadError what="conversations" onRetry={onRetry} />
  if (!conversations) return <SkeletonRows />
  if (conversations.length === 0) return <EmptyMessage icon={Inbox} title={m.noMessagesYet} text={m.startAConversationWith} />
  return (
    <ul aria-label={m.conversations}>
      {conversations.map((conversation) => {
        const { other, last_message: lastMessage } = conversation
        const isSelected = conversation.id === selectedId
        const hasUnread = conversation.unread_count > 0
        const preview = getPreview({ lastMessage, otherMembershipId: other.membership_id })
        return (
          <li key={conversation.id} className="border-b border-rule last:border-b-0">
            <button
              type="button"
              aria-current={isSelected ? 'true' : undefined}
              className={`grid w-full grid-cols-[minmax(0,1fr)] gap-1 px-5 py-3.5 text-left transition-colors duration-150 hover:bg-mist ${isSelected ? 'bg-green-wash' : ''}`}
              onClick={() => onSelect(conversation.id)}
            >
              <span className="flex items-center justify-between gap-3">
                <span className={`flex min-w-0 items-center gap-2 ${hasUnread ? 'font-bold' : 'font-semibold'}`}>
                  {hasUnread ? <span className="size-2 flex-none rounded-full bg-green-deep" aria-hidden="true" /> : null}
                  <span className="truncate" title={fullName(other)}>
                    {fullName(other)}
                  </span>
                </span>
                {hasUnread ? (
                  <span className="min-w-6 flex-none rounded-full bg-green-deep px-2 py-0.5 text-center text-[0.8rem] font-bold text-white" aria-label={`${conversation.unread_count} unread`}>
                    {conversation.unread_count}
                  </span>
                ) : null}
              </span>
              <span className="text-[0.82rem] text-ink-3">
                {ROLE_LABELS[other.role]} · <time dateTime={conversation.last_message_at}>{formatDateTime(conversation.last_message_at)}</time>
              </span>
              <span className={`truncate text-[0.95rem] ${hasUnread ? 'text-ink' : 'text-ink-2'}`} title={preview}>
                {preview}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
