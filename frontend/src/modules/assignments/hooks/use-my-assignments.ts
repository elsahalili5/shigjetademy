import { useQuery } from '@tanstack/react-query'
import { useLearningChild } from '#/lib/learning-child'
import { assignmentsApi } from '../api/assignments-api'
import { assignmentQueryKeys } from '../utils/query-keys'

/** The student's assignments across all their groups, soonest due first, with their own hand-ins; a guardian reading as a child gets that child's */
export function useMyAssignments(organizationId: string) {
  const studentId = useLearningChild()
  return useQuery({
    queryKey: assignmentQueryKeys.mine({ organizationId, studentId }),
    queryFn: () => assignmentsApi.listMine({ organizationId, studentId }),
  })
}
