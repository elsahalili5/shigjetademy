import { apiClient } from '#/api/client'
import type { LecturerPerformance, MyTeaching } from '@shigjetademy/shared/lecturers'

export const myTeachingApi = {
  get: (organizationId: string) => apiClient.get<MyTeaching>(`/organizations/${organizationId}/me/lecturer`),
  getPerformance: ({ organizationId, termId }: { organizationId: string; termId: string | null }) =>
    apiClient.get<LecturerPerformance>(`/organizations/${organizationId}/me/teaching/performance`, { params: termId ? { term_id: termId } : {} }),
}
