import { useQuery } from '@tanstack/react-query'
import { lessonPlansApi } from '../api/lesson-plans-api'

export const lessonPlansQueryKey = (organizationId: string) => ['organizations', organizationId, 'lesson-plans'] as const

export const lessonScheduleQueryKey = (organizationId: string) => [...lessonPlansQueryKey(organizationId), 'schedule'] as const

type UseLessonScheduleParams = {
  organizationId: string
  from: string
  to: string
}

/** Every lesson between two days that this user may plan, day by day, with how far each plan has got */
export function useLessonSchedule({ organizationId, from, to }: UseLessonScheduleParams) {
  return useQuery({
    queryKey: [...lessonScheduleQueryKey(organizationId), from, to],
    queryFn: () => lessonPlansApi.schedule({ organizationId, from, to }),
  })
}
