import { useQuery } from '@tanstack/react-query'
import { useLearningChild } from '#/lib/learning-child'
import { materialsApi } from '../api/materials-api'
import { materialQueryKeys } from '../utils/query-keys'

/** The groups and courses the member reads materials in; can_post marks where they may share. A guardian reading as a child gets that child's. */
export function useMaterialSpaces(organizationId: string) {
  const studentId = useLearningChild()
  return useQuery({
    queryKey: materialQueryKeys.spaces({ organizationId, studentId }),
    queryFn: () => materialsApi.listSpaces({ organizationId, studentId }),
  })
}
