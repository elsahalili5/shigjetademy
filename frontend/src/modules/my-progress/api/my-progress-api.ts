import { apiClient } from '#/api/client'
import type { MyAttendance } from '@shigjetademy/shared/students'

export const myProgressApi = {
  getAttendance: (organizationId: string) => apiClient.get<MyAttendance>(`/organizations/${organizationId}/me/student/attendance`),
}
