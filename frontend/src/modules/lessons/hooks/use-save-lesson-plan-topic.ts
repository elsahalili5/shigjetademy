import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { LessonPlan, LessonScheduleItem } from '@shigjetademy/shared/lesson-plans'
import { lessonPlansApi } from '../api/lesson-plans-api'
import type { PlanParams } from '../api/lesson-plans-api'
import { getLessonKey, withSavedPlan } from '../utils/lesson-schedule'
import { lessonPlanQueryKey } from './use-lesson-plan'
import { lessonScheduleQueryKey } from './use-lesson-schedule'

/** Saves the planned topic and writes it straight into the cached plan and the Lessons list */
export function useSaveLessonPlanTopic(params: PlanParams) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (topic: string | null) => lessonPlansApi.saveTopic({ ...params, topic }),
    onSuccess: (saved) => {
      queryClient.setQueryData<LessonPlan>(lessonPlanQueryKey(params), saved)
      // The Lessons list shows whether each lesson is planned and covered, so the saved lesson's row follows at once
      queryClient.setQueriesData<LessonScheduleItem[]>({ queryKey: lessonScheduleQueryKey(params.organizationId) }, (lessons) =>
        lessons?.map((lesson) => (getLessonKey(lesson) === getLessonKey({ group_id: params.groupId, date: params.date, start_time: params.startTime }) ? withSavedPlan({ lesson, plan: saved }) : lesson)),
      )
    },
  })
}
