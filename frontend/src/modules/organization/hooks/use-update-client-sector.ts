import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ClientOrganization, ClientOrganizationDetail } from '@shigjetademy/shared/organization'
import { organizationApi } from '../api/organization-api'
import { CLIENTS_QUERY_KEY } from './use-clients'
import { clientQueryKey } from './use-client'

// The new sector is written into the cached client and the clients list, so both update without a refetch
export function useUpdateClientSector() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: organizationApi.updateSector,
    onSuccess: ({ id, sector }) => {
      queryClient.setQueryData<ClientOrganizationDetail>(clientQueryKey(id), (client) => (client ? { ...client, sector } : client))
      queryClient.setQueryData<ClientOrganization[]>(CLIENTS_QUERY_KEY, (clients) => clients?.map((client) => (client.id === id ? { ...client, sector } : client)))
    },
  })
}
