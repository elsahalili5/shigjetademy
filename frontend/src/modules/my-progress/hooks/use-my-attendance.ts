import { useQuery } from '@tanstack/react-query'
import { myProgressApi } from '../api/my-progress-api'

/** The student's own attendance marks and rate */
export function useMyAttendance(organizationId: string) {
  return useQuery({ queryKey: ['organizations', organizationId, 'me', 'student', 'attendance'], queryFn: () => myProgressApi.getAttendance(organizationId) })
}
