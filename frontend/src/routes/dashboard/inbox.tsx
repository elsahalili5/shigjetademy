import { Navigate, createFileRoute } from '@tanstack/react-router'
import { requireOrganizationMember } from '#/lib/route-guard'
import { useTitle } from '#/lib/use-title'
import { useActiveMembership } from '#/modules/auth/hooks/use-active-membership'
import { InboxPage } from '#/modules/inbox/components/inbox-page'
import { validateInboxSearch } from '#/modules/inbox/utils/inbox-search'

// Every member of the organization has an inbox
export const Route = createFileRoute('/dashboard/inbox')({
  // The open conversation, so a notification can link to it
  validateSearch: validateInboxSearch,
  beforeLoad: ({ context }) => requireOrganizationMember(context.queryClient),
  component: DashboardInboxPage,
})

function DashboardInboxPage() {
  useTitle('Inbox · Shigjetademy')
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const membership = useActiveMembership()
  if (!membership) return <Navigate to="/dashboard" />
  const { organization } = membership
  const handleSelect = (conversationId: string) => void navigate({ search: { conversation: conversationId } })
  // Keyed by organization, so switching organizations starts from that organization's conversations
  return <InboxPage key={organization.id} organizationId={organization.id} organizationName={organization.name} conversationId={search.conversation} onSelect={handleSelect} />
}
