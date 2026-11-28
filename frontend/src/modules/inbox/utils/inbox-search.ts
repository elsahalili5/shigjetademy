/** What /dashboard/inbox keeps in the address: the open conversation */
export type InboxSearch = {
  conversation?: string
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** The conversation in the address; anything that isn't an id counts as absent. Which ids exist for the member is decided by their conversation list. */
export const validateInboxSearch = (search: Record<string, unknown>): InboxSearch =>
  typeof search.conversation === 'string' && UUID_PATTERN.test(search.conversation) ? { conversation: search.conversation } : {}
