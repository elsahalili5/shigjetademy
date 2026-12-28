import { z } from 'zod'
import { TIME_PATTERN } from '@shigjetademy/shared/groups'
import { LESSON_SCHEDULE_MAX_DAYS } from '@shigjetademy/shared/lesson-plans'

export { lessonPlanCoveredSchema, lessonPlanTopicSchema } from '@shigjetademy/shared/lesson-plans'

export const lessonPlanSessionsQuerySchema = z.object({
  date: z.iso.date('Invalid date'),
})

/** A stretch of days, first and last included, no longer than the list allows */
export const lessonScheduleQuerySchema = z
  .object({ from: z.iso.date('Invalid date'), to: z.iso.date('Invalid date') })
  .refine(({ from, to }) => from <= to, { message: 'The start date is after the end date.', path: ['to'] })
  .refine(({ from, to }) => (Date.parse(to) - Date.parse(from)) / 86_400_000 < LESSON_SCHEDULE_MAX_DAYS, { message: `Choose at most ${LESSON_SCHEDULE_MAX_DAYS} days.`, path: ['to'] })

export const lessonPlanGroupParamSchema = z.object({
  organizationId: z.uuid('Invalid organization id'),
  groupId: z.uuid('Invalid group id'),
})

export const lessonPlanParamSchema = lessonPlanGroupParamSchema.extend({
  date: z.iso.date('Invalid date'),
  /** The session's start, which tells apart two sessions of the group that day */
  startTime: z.string().regex(TIME_PATTERN, 'Invalid start time'),
})
