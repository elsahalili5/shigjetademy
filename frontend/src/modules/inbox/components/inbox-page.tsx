import { useRef } from 'react'
import { MessageSquare } from 'lucide-react'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { TableAddButton } from '#/components/TableToolbar'
import { useInboxConversations } from '../hooks/use-inbox-conversations'
import { ConversationList } from './conversation-list'
import { ConversationThread, NoConversationSelected } from './conversation-thread'
import { NewMessageDialog } from './new-message-dialog'
import { useMessages } from '#/lib/i18n'
import { inboxPageMessages } from './inbox-page.messages'

interface InboxPageProps {
  organizationId: string
  organizationName: string
  /** The conversation in the address; ignored unless it is one of the member's */
  conversationId: string | undefined
  onSelect: (conversationId: string) => void
}

/** Private messages: the member's conversations on the left, the open one on the right (below it on narrow screens) */
export function InboxPage({ organizationId, organizationName, conversationId, onSelect }: InboxPageProps) {
  const m = useMessages(inboxPageMessages)
  const conversations = useInboxConversations(organizationId)
  // Only an id from the member's own list opens, so the page never asks for one it was not given
  const selectedId = conversations.data?.find((conversation) => conversation.id === conversationId)?.id ?? null
  const dialogRef = useRef<HTMLDialogElement>(null)

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={MessageSquare} title={m.inbox} subtitle={`${organizationName} · private messages`} />
      <div className="px-[clamp(20px,3.4vw,44px)] pb-5">
        <TableAddButton label={m.newMessage} onClick={() => dialogRef.current?.showModal()} />
      </div>
      <div className="grid flex-1 grid-cols-[minmax(260px,360px)_minmax(0,1fr)] items-stretch px-[clamp(20px,3.4vw,44px)] pb-10 max-[1000px]:grid-cols-1">
        <section className="min-h-[320px] overflow-hidden rounded-l-card border border-rule max-[1000px]:rounded-card" aria-label={m.yourConversations}>
          <ConversationList status={conversations.status} conversations={conversations.data} selectedId={selectedId} onSelect={onSelect} onRetry={() => void conversations.refetch()} />
        </section>
        <section className="flex min-h-[420px] min-w-0 flex-col rounded-r-card border border-l-0 border-rule max-[1000px]:mt-4 max-[1000px]:rounded-card max-[1000px]:border-l" aria-label={m.conversation}>
          {selectedId ? <ConversationThread key={selectedId} organizationId={organizationId} conversationId={selectedId} /> : <NoConversationSelected />}
        </section>
      </div>
      <NewMessageDialog dialogRef={dialogRef} organizationId={organizationId} onStarted={onSelect} />
    </div>
  )
}
