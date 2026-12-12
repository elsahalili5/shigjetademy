import { useId } from 'react'
import type { FormEvent } from 'react'
import { X } from 'lucide-react'
import { TEST_FEEDBACK_MAX_LENGTH } from '@shigjetademy/shared/tests'
import type { TestAttemptReview } from '@shigjetademy/shared/tests'
import { FormAlert } from '#/components/FormAlert'
import { LoadError } from '#/components/LoadError'
import { SectionCard } from '#/components/SectionCard'
import { SkeletonRows } from '#/components/SkeletonRows'
import { getErrorMessage } from '#/lib/error-message'
import { fullName } from '#/lib/full-name'
import { INPUT_CLASS } from '#/modules/auth/components/auth-field'
import { useAttemptReview } from '../hooks/use-attempt-review'
import { useMarkAttempt } from '../hooks/use-mark-attempt'
import { useMarksForm } from '../hooks/use-marks-form'
import { toMarkInput } from '../utils/marks-form'
import type { MarksFormValues } from '../utils/marks-form'
import { AnswerReview } from './answer-review'

interface AttemptReviewPanelProps {
  organizationId: string
  testId: string
  studentId: string
  /** The test's setters mark until the group is archived */
  canMark: boolean
  onClose: () => void
}

/** One student's answers, with the correct options, and marks for their written answers once they have submitted */
export function AttemptReviewPanel({ organizationId, testId, studentId, canMark, onClose }: AttemptReviewPanelProps) {
  const review = useAttemptReview({ organizationId, testId, studentId })
  const markAttempt = useMarkAttempt({ organizationId, testId, studentId })
  const name = review.data ? fullName(review.data.student) : 'Student'

  return (
    <SectionCard
      title={`${name}’s answers`}
      action={
        <button type="button" className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-mist hover:text-ink" aria-label="Close answers" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      }
    >
      {review.status === 'error' ? <LoadError what="answers" onRetry={() => void review.refetch()} /> : null}
      {review.data ? (
        // Keyed by the saved marks, so a save starts the form again from them
        <MarksForm key={JSON.stringify(review.data.answers)} review={review.data} markAttempt={markAttempt} canMark={canMark && review.data.attempt.status === 'SUBMITTED'} />
      ) : null}
      {review.status === 'pending' ? <SkeletonRows /> : null}
    </SectionCard>
  )
}

interface MarksFormProps {
  review: TestAttemptReview
  markAttempt: ReturnType<typeof useMarkAttempt>
  canMark: boolean
}

function MarksForm({ review, markAttempt, canMark }: MarksFormProps) {
  const form = useMarksForm(review)
  const markIndexOf = new Map(form.getValues('marks').map((mark, index) => [mark.question_id, index]))
  const hasWritten = markIndexOf.size > 0

  const handleValid = (values: MarksFormValues) => markAttempt.mutate(toMarkInput(values))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => void form.handleSubmit(handleValid)(event)

  return (
    <form noValidate onSubmit={handleSubmit}>
      <p className="border-b border-rule px-5 py-3 text-[0.93rem] text-ink-2">
        {review.attempt.awarded_points} / {review.test.max_points} points so far
        {review.attempt.unmarked_count > 0 ? ` · ${review.attempt.unmarked_count} to mark` : null}
        {review.attempt.status === 'IN_PROGRESS' ? ' · still taking the test' : null}
      </p>
      <ol>
        {review.questions.map((question, index) => {
          const markIndex = markIndexOf.get(question.id)
          return (
            <AnswerReview
              key={question.id}
              number={index + 1}
              question={{ ...question, correctOptionIds: question.options.filter((option) => option.is_correct).map((option) => option.id) }}
              answer={review.answers.find((answer) => answer.question_id === question.id)}
            >
              {canMark && markIndex !== undefined ? <MarkFields form={form} index={markIndex} questionNumber={index + 1} maxPoints={question.points} isDisabled={markAttempt.isPending} /> : null}
            </AnswerReview>
          )
        })}
      </ol>
      {canMark && hasWritten ? (
        <div className="grid gap-3 border-t border-rule px-5 py-4">
          {markAttempt.error ? <FormAlert>{getErrorMessage(markAttempt.error)}</FormAlert> : null}
          {markAttempt.isSuccess ? (
            <p className="text-[0.93rem] font-[550] text-green-deep" role="status">
              Marks saved.
            </p>
          ) : null}
          <button type="submit" className="button button--primary min-h-10 w-fit px-4 text-base" disabled={markAttempt.isPending}>
            {markAttempt.isPending ? 'Saving…' : 'Save marks'}
          </button>
        </div>
      ) : null}
    </form>
  )
}

interface MarkFieldsProps {
  form: ReturnType<typeof useMarksForm>
  index: number
  questionNumber: number
  maxPoints: number
  isDisabled: boolean
}

/** Points and a note for one written answer */
function MarkFields({ form, index, questionNumber, maxPoints, isDisabled }: MarkFieldsProps) {
  const ids = { points: useId(), feedback: useId() }
  const errors = form.formState.errors.marks?.[index]

  return (
    <div className="grid gap-2 rounded-xl border border-rule px-3.5 py-3 sm:grid-cols-[9rem_1fr]">
      <div className="grid gap-1">
        <label htmlFor={ids.points} className="text-[0.93rem] font-[650]">
          Points for question {questionNumber}
        </label>
        <div className="flex items-center gap-2">
          <input id={ids.points} inputMode="numeric" className={`${INPUT_CLASS} w-20`} aria-invalid={!!errors?.awarded_points} disabled={isDisabled} {...form.register(`marks.${index}.awarded_points`)} />
          <span className="text-ink-3">/ {maxPoints}</span>
        </div>
        {errors?.awarded_points?.message ? <p className="text-[0.9rem] font-[550] text-coral-deep">{errors.awarded_points.message}</p> : null}
      </div>
      <div className="grid gap-1">
        <label htmlFor={ids.feedback} className="text-[0.93rem] font-[650]">
          Note for question {questionNumber}
        </label>
        <textarea id={ids.feedback} className={`${INPUT_CLASS} min-h-[50px] resize-y py-2`} maxLength={TEST_FEEDBACK_MAX_LENGTH} disabled={isDisabled} {...form.register(`marks.${index}.feedback`)} />
      </div>
    </div>
  )
}
