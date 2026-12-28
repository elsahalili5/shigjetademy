import { useQuery } from '@tanstack/react-query'
import { organizationApi } from '../api/organization-api'

export const OWNER_MESSAGES_QUERY_KEY = ['organizations', 'owner-messages'] as const

/** The messages platform admins sent to school owners, newest first */
export function useOwnerMessages() {
  return useQuery({ queryKey: OWNER_MESSAGES_QUERY_KEY, queryFn: organizationApi.ownerMessages })
}
