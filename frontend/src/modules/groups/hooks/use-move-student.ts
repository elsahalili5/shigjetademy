import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { GroupMoveInput } from '@shigjetademy/shared/groups'
import { groupsApi } from '../api/groups-api'
import { groupsQueryKey } from './use-groups'

type UseMoveStudentParams = {
  organizationId: string
  groupId: string
  enrolmentId: string
}

/** Moves a student to another group in one step, with what they paid carried over as credit if asked; both groups and the payments load again */
export function useMoveStudent({ organizationId, groupId, enrolmentId }: UseMoveStudentParams) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: GroupMoveInput) => groupsApi.move({ organizationId, groupId, enrolmentId, ...input }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: groupsQueryKey(organizationId) })
      await queryClient.invalidateQueries({ queryKey: ['organizations', organizationId, 'payments'] })
    },
  })
}
