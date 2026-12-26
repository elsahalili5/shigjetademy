import { useId } from 'react'
import type { FormEvent, RefObject } from 'react'
import { TEST_FEEDBACK_MAX_LENGTH } from '@shigjetademy/shared/tests'
import type { TestAttemptReview, TestStudent } from '@shigjetademy/shared/tests'
import { FormAlert } from '#/components/FormAlert'
import { FormDialog } from '#/components/FormDialog'
import { LoadError } from '#/components/LoadError'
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
import { TestBadge } from './test-badge'
import { useMessages } from '#/lib/i18n'
import { attemptReviewDialogMessages } from './attempt-review-dialog.messages'

interface AttemptReviewDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>
  organizationId: string
  testId: string
  /** The student whose answers are open; null while the dialog is closed */
  student: TestStudent | null
  /** The test's setters mark until the group is archived */
  canMark: boolean
  onClose: () => void
}

/** One student's answers in a modal, with the correct options, and marks for their written answers once they have submitted */
export function AttemptReviewDialog({ dialogRef, organizationId, testId, student, canMark, onClose }: AttemptReviewDialogProps) {
  const m = useMessages(attemptReviewDialogMessages)
  return (
    <FormDialog dialogRef={dialogRef} size="wide" title={student ? `${fullName(student)}’s answers` : m.answers} subtitle={m.theirAnswersNextTo} onClose={onClose}>
      {/* Keyed by the student, so another student's answers start fresh */}
      {student ? <AttemptReviewBody key={student.id} organizationId={organizationId} testId={testId} studentId={student.id} canMark={canMark} /> : null}
    </FormDialog>
  )
}

interface AttemptReviewBodyProps {
  organizationId: string
  testId: string
  studentId: string
  canMark: boolean
}

function AttemptReviewBody({ organizationId, testId, studentId, canMark }: AttemptReviewBodyProps) {
  const review = useAttemptReview({ organizationId, testId, studentId })
  const markAttempt = useMarkAttempt({ organizationId, testId, studentId })

  if (review.status === 'error') return <LoadError what="answers" onRetry={() => void review.refetch()} />
  if (!review.data) return <SkeletonRows />
  // Keyed by the saved marks, so a save starts the form again from them
  return <MarksForm key={JSON.stringify(review.data.answers)} review={review.data} markAttempt={markAttempt} canMark={canMark && review.data.attempt.status === 'SUBMITTED'} />
}

interface MarksFormProps {
  review: TestAttemptReview
  markAttempt: ReturnType<typeof useMarkAttempt>
  canMark: boolean
}

function MarksForm({ review, markAttempt, canMark }: MarksFormProps) {
  const m = useMessages(attemptReviewDialogMessages)
  const form = useMarksForm(review)
  const markIndexOf = new Map(form.getValues('marks').map((mark, index) => [mark.question_id, index]))
  const hasWritten = markIndexOf.size > 0

  const handleValid = (values: MarksFormValues) => markAttempt.mutate(toMarkInput(values))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => void form.handleSubmit(handleValid)(event)

  return (
    <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2.5 border-b border-rule bg-haze px-6 py-3">
        <span className="text-[1.05rem] font-semibold tabular-nums">
          {review.attempt.awarded_points} / {review.test.max_points} points
        </span>
        {review.attempt.status === 'IN_PROGRESS' ? <TestBadge tone="amber">{m.takingItNow}</TestBadge> : null}
        {review.attempt.unmarked_count > 0 ? <TestBadge tone="coral">{m.countToMark(review.attempt.unmarked_count)}</TestBadge> : null}
        {review.attempt.status === 'SUBMITTED' && review.attempt.unmarked_count === 0 ? <TestBadge tone="green">{m.fullyMarked}</TestBadge> : null}
      </div>
      <ol className="min-h-0 flex-1 overflow-y-auto">
        {review.questions.map((question, index) => {
          const markIndex = markIndexOf.get(question.id)
          return (
            <AnswerReview
              key={question.id}
              number={index + 1}
              question={{ ...question, correctOptionIds: question.options.filter((option) => option.is_correct).map((option) => option.id) }}
              answer={review.answers.find((answer) => answer.question_id === question.id)}
              unmarkedLabel={m.toMark}
            >
              {canMark && markIndex !== undefined ? <MarkFields form={form} index={markIndex} questionNumber={index + 1} maxPoints={question.points} isDisabled={markAttempt.isPending} /> : null}
            </AnswerReview>
          )
        })}
      </ol>
      {canMark && hasWritten ? (
        <div className="flex flex-wrap items-center gap-3 border-t border-rule bg-white px-6 py-4">
          {markAttempt.error ? <FormAlert>{getErrorMessage(markAttempt.error)}</FormAlert> : null}
          {markAttempt.isSuccess ? (
            <p className="text-[0.93rem] font-[550] text-green-deep" role="status">
              {m.marksSaved}
            </p>
          ) : null}
          <button type="submit" className="button button--primary ml-auto min-h-10 w-fit px-4 text-base" disabled={markAttempt.isPending}>
            {markAttempt.isPending ? m.saving : m.saveMarks}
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
  const m = useMessages(attemptReviewDialogMessages)
  const ids = { points: useId(), feedback: useId() }
  const errors = form.formState.errors.marks?.[index]

  return (
    <div className="grid gap-2 rounded-xl border border-rule px-3.5 py-3 sm:grid-cols-[9rem_1fr]">
      <div className="grid gap-1">
        <label htmlFor={ids.points} className="text-[0.93rem] font-[650]">
          {m.pointsFor(questionNumber)}
        </label>
        <div className="flex items-center gap-2">
          <input id={ids.points} inputMode="numeric" className={`${INPUT_CLASS} w-20`} aria-invalid={!!errors?.awarded_points} disabled={isDisabled} {...form.register(`marks.${index}.awarded_points`)} />
          <span className="text-ink-3">/ {maxPoints}</span>
        </div>
        {errors?.awarded_points?.message ? <p className="text-[0.9rem] font-[550] text-coral-deep">{errors.awarded_points.message}</p> : null}
      </div>
      <div className="grid gap-1">
        <label htmlFor={ids.feedback} className="text-[0.93rem] font-[650]">
          {m.noteFor(questionNumber)}
        </label>
        <textarea id={ids.feedback} className={`${INPUT_CLASS} min-h-[50px] resize-y py-2`} maxLength={TEST_FEEDBACK_MAX_LENGTH} disabled={isDisabled} {...form.register(`marks.${index}.feedback`)} />
      </div>
    </div>
  )
}
