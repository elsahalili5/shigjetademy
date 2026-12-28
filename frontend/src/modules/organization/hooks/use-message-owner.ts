import { useMutation, useQueryClient } from '@tanstack/react-query'
import { organizationApi } from '../api/organization-api'
import { OWNER_MESSAGES_QUERY_KEY } from './use-owner-messages'

/** Sends the platform admin's message to a school's owner, by email and to their bell; the sent list reloads, since only the server knows the new entry's id */
export function useMessageOwner() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: organizationApi.messageOwner,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: OWNER_MESSAGES_QUERY_KEY }),
  })
}
