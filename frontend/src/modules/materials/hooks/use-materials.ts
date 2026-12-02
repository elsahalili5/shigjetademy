import { useQuery } from '@tanstack/react-query'
import type { SpaceRef } from '@shigjetademy/shared/spaces'
import { useLearningChild } from '#/lib/learning-child'
import { materialsApi } from '../api/materials-api'
import { materialQueryKeys } from '../utils/query-keys'

type UseMaterialsParams = {
  organizationId: string
  space: Pick<SpaceRef, 'kind' | 'id'>
}

/** The materials shared with one group or course, newest first */
export function useMaterials({ organizationId, space }: UseMaterialsParams) {
  const studentId = useLearningChild()
  return useQuery({
    queryKey: materialQueryKeys.list({ organizationId, space, studentId }),
    queryFn: () => materialsApi.list({ organizationId, studentId, space_kind: space.kind, space_id: space.id }),
  })
}
