import { apiClient } from '#/api/client'
import type { LessonPlan, LessonPlanCoveredInput, LessonPlanTopicInput, LessonScheduleItem } from '@shigjetademy/shared/lesson-plans'

type ScheduleParams = {
  organizationId: string
  /** The first and last day, 'YYYY-MM-DD', included */
  from: string
  to: string
}

type GroupPlansParams = {
  organizationId: string
  groupId: string
}

/** One session's plan: the group, the day and the session's start as 'HH:MM' */
export type PlanParams = GroupPlansParams & {
  date: string
  startTime: string
}

const groupPlansPath = ({ organizationId, groupId }: GroupPlansParams) => `/organizations/${organizationId}/groups/${groupId}/lesson-plans`

const planPath = ({ date, startTime, ...params }: PlanParams) => `${groupPlansPath(params)}/${date}/${startTime}`

export const lessonPlansApi = {
  schedule: ({ organizationId, from, to }: ScheduleParams) => apiClient.get<LessonScheduleItem[]>(`/organizations/${organizationId}/lesson-plans/schedule`, { params: { from, to } }),
  groupPlans: (params: GroupPlansParams) => apiClient.get<LessonPlan[]>(groupPlansPath(params)),
  plan: (params: PlanParams) => apiClient.get<LessonPlan>(planPath(params)),
  saveTopic: ({ topic, ...params }: PlanParams & LessonPlanTopicInput) => apiClient.put<LessonPlan, LessonPlanTopicInput>(`${planPath(params)}/topic`, { topic }),
  saveCovered: ({ covered, ...params }: PlanParams & LessonPlanCoveredInput) => apiClient.put<LessonPlan, LessonPlanCoveredInput>(`${planPath(params)}/covered`, { covered }),
}
