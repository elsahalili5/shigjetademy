import { z } from 'zod'
import { TEST_FEEDBACK_MAX_LENGTH } from '@shigjetademy/shared/tests'
import type { MarkTestAttemptInput, TestAttemptReview } from '@shigjetademy/shared/tests'
import { WHOLE_NUMBER } from './points'

/** Points are typed as text; each is checked against its own question's points */
export const createMarksFormSchema = (maxPointsById: Record<string, number>) =>
  z.object({
    marks: z.array(
      z
        .object({
          question_id: z.string(),
          awarded_points: z.string(),
          feedback: z.string().max(TEST_FEEDBACK_MAX_LENGTH, `Keep the note under ${TEST_FEEDBACK_MAX_LENGTH} characters.`),
        })
        .superRefine((mark, context) => {
          const points = mark.awarded_points.trim()
          if (!WHOLE_NUMBER.test(points)) {
            context.addIssue({ code: 'custom', path: ['awarded_points'], message: 'Enter whole points.' })
            return
          }
          const max = maxPointsById[mark.question_id] ?? 0
          if (Number(points) > max) context.addIssue({ code: 'custom', path: ['awarded_points'], message: `At most ${max}.` })
        }),
    ),
  })

export type MarksFormValues = z.infer<ReturnType<typeof createMarksFormSchema>>

/** One line per written question, from its saved mark */
export const toMarksFormValues = (review: TestAttemptReview): MarksFormValues => ({
  marks: review.questions
    .filter((question) => question.kind === 'WRITTEN')
    .map((question) => {
      const answer = review.answers.find((item) => item.question_id === question.id)
      return { question_id: question.id, awarded_points: answer?.awarded_points === null || answer?.awarded_points === undefined ? '' : String(answer.awarded_points), feedback: answer?.feedback ?? '' }
    }),
})

export const getWrittenMaxPoints = (review: TestAttemptReview) => Object.fromEntries(review.questions.filter((question) => question.kind === 'WRITTEN').map((question) => [question.id, question.points]))

export const toMarkInput = (values: MarksFormValues): MarkTestAttemptInput => ({
  marks: values.marks.map((mark) => ({ question_id: mark.question_id, awarded_points: Number(mark.awarded_points.trim()), feedback: mark.feedback.trim() })),
})
