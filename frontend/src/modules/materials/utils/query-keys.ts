import type { SpaceRef } from '@shigjetademy/shared/spaces'

type ListKeyParams = {
  organizationId: string
  space: Pick<SpaceRef, 'kind' | 'id'>
  /** A guardian reading as their linked child */
  studentId?: string | null
}

type SpacesKeyParams = {
  organizationId: string
  studentId?: string | null
}

export const materialQueryKeys = {
  spaces: ({ organizationId, studentId }: SpacesKeyParams) => ['organizations', organizationId, ...(studentId ? ['children', studentId] : []), 'materials', 'spaces'] as const,
  list: ({ organizationId, space, studentId }: ListKeyParams) => ['organizations', organizationId, ...(studentId ? ['children', studentId] : []), 'materials', 'list', space.kind, space.id] as const,
}
