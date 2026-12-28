import { useQuery } from '@tanstack/react-query'
import { groupsApi } from '../api/groups-api'
import { groupsQueryKey } from './use-groups'

type UseMovableCreditParams = {
  organizationId: string
  groupId: string
  enrolmentId: string
}

/** What the student paid for this seat, offered as credit when they move to another course */
export function useMovableCredit({ organizationId, groupId, enrolmentId }: UseMovableCreditParams) {
  return useQuery({
    queryKey: [...groupsQueryKey(organizationId), groupId, 'enrolments', enrolmentId, 'credit'],
    queryFn: () => groupsApi.movableCredit({ organizationId, groupId, enrolmentId }),
  })
}
