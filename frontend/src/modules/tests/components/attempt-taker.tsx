import { useState } from 'react'
import { Clock } from 'lucide-react'
import type { StudentAttempt } from '@shigjetademy/shared/tests'
import { ConfirmGroup } from '#/components/ConfirmGroup'
import { FormAlert } from '#/components/FormAlert'
import { getErrorMessage } from '#/lib/error-message'
import type { useAttemptActions } from '../hooks/use-attempt-actions'
import { useRemainingSeconds } from '../hooks/use-remaining-seconds'
import { getDraft, isAnswered, toAnswerDrafts, toggleOption } from '../utils/attempt-drafts'
import type { AnswerDraft } from '../utils/attempt-drafts'
import { getCountdownLabel } from '../utils/points'
import { AnswerInput } from './answer-input'

/** The countdown turns urgent in the last five minutes */
const URGENT_SECONDS = 300

interface AttemptTakerProps {
  attempt: StudentAttempt
  actions: ReturnType<typeof useAttemptActions>
  /** Reads the attempt again once its time is up, when the server counts it as submitted */
  onTimeUp: () => void
}

/** Taking the test: one question at a time with the clock running; choices save as they are made and written answers when the student leaves the box */
export function AttemptTaker({ attempt, actions, onTimeUp }: AttemptTakerProps) {
  const [drafts, setDrafts] = useState(() => toAnswerDrafts(attempt))
  const [index, setIndex] = useState(0)
  const [isConfirmingSubmit, setIsConfirmingSubmit] = useState(false)
  const remaining = useRemainingSeconds(attempt.deadline_at)
  const question = attempt.questions[index]
  const savedText = (questionId: string) => attempt.answers.find((answer) => answer.question_id === questionId)?.text ?? ''
  const answeredCount = attempt.questions.filter((item) => isAnswered(getDraft({ drafts, questionId: item.id }))).length
  // A save in flight doesn't block the buttons: leaving a written answer saves it on blur, and the click that caused the blur must still land
  const isBusy = actions.submit.isPending

  const saveDraft = (questionId: string, draft: AnswerDraft) => actions.saveAnswer.mutateAsync({ questionId, input: { selected_option_ids: draft.selected, text: draft.text } })

  /** A written answer typed since its last save goes to the server first; false when that save failed, which the save's error line shows */
  const saveWrittenIfChanged = async () => {
    if (!question || question.kind !== 'WRITTEN') return true
    const draft = getDraft({ drafts, questionId: question.id })
    if (draft.text === savedText(question.id)) return true
    try {
      await saveDraft(question.id, draft)
      return true
    } catch {
      return false
    }
  }

  const handleToggleOption = (optionId: string) => {
    if (!question) return
    const current = getDraft({ drafts, questionId: question.id })
    const selected = toggleOption({ question, selected: current.selected, optionId })
    setDrafts({ ...drafts, [question.id]: { ...current, selected } })
    actions.saveAnswer.mutate({ questionId: question.id, input: { selected_option_ids: selected, text: '' } })
  }

  const handleTextChange = (text: string) => {
    if (!question) return
    setDrafts({ ...drafts, [question.id]: { ...getDraft({ drafts, questionId: question.id }), text } })
  }

  // A failed save keeps the student on the question, so the answer isn't lost
  const handleGoTo = async (next: number) => {
    if (await saveWrittenIfChanged()) setIndex(next)
  }

  const handleSubmit = async () => {
    setIsConfirmingSubmit(false)
    if (await saveWrittenIfChanged()) actions.submit.mutate()
  }

  if (remaining === 0) {
    return (
      <div className="grid gap-3 rounded-card border border-rule px-5 py-5" role="status">
        <p className="font-semibold">Time is up.</p>
        <p className="text-ink-2">Your saved answers are submitted.</p>
        <button type="button" className="button button--primary min-h-10 w-fit px-4 text-base" onClick={onTimeUp}>
          See your test
        </button>
      </div>
    )
  }

  if (!question) return null

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-rule px-5 py-3">
        <p className="text-ink-2">
          {answeredCount} of {attempt.questions.length} answered
        </p>
        <p className={`flex items-center gap-2 font-data font-semibold ${remaining <= URGENT_SECONDS ? 'text-coral-deep' : 'text-ink'}`} role="timer" aria-label="Time left">
          <Clock size={17} aria-hidden="true" />
          {getCountdownLabel(remaining)}
        </p>
      </div>

      <nav aria-label="Questions">
        <ol className="flex flex-wrap gap-2">
          {attempt.questions.map((item, itemIndex) => {
            const isCurrent = itemIndex === index
            const isDone = isAnswered(getDraft({ drafts, questionId: item.id }))
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`grid size-10 place-items-center rounded-xl border font-semibold ${isCurrent ? 'border-green-deep bg-green-deep text-white' : 'border-rule'} ${isDone && !isCurrent ? 'bg-green-wash' : ''}`}
                  aria-label={`Question ${itemIndex + 1}${isDone ? ', answered' : ''}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  disabled={isBusy}
                  onClick={() => void handleGoTo(itemIndex)}
                >
                  {itemIndex + 1}
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      <section className="rounded-card border border-rule px-5 py-5" aria-label={`Question ${index + 1}`}>
        <AnswerInput
          number={index + 1}
          question={question}
          draft={getDraft({ drafts, questionId: question.id })}
          isDisabled={actions.submit.isPending}
          onToggleOption={handleToggleOption}
          onTextChange={handleTextChange}
          onTextBlur={() => void saveWrittenIfChanged()}
        />
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="button button--ghost min-h-10 px-4 text-base" disabled={index === 0 || isBusy} onClick={() => void handleGoTo(index - 1)}>
          Previous
        </button>
        <button type="button" className="button button--ghost min-h-10 px-4 text-base" disabled={index === attempt.questions.length - 1 || isBusy} onClick={() => void handleGoTo(index + 1)}>
          Next
        </button>
        <span className="flex-1" />
        <p className="text-[0.93rem] text-ink-3" role="status">
          {actions.saveAnswer.isPending ? 'Saving…' : null}
        </p>
        {isConfirmingSubmit ? (
          <ConfirmGroup
            label="Submit test"
            question={answeredCount < attempt.questions.length ? `${attempt.questions.length - answeredCount} unanswered. Submit anyway?` : 'Submit? Answers can’t change after.'}
            confirmLabel="Submit"
            onConfirm={() => void handleSubmit()}
            onCancel={() => setIsConfirmingSubmit(false)}
          />
        ) : (
          <button type="button" className="button button--primary min-h-10 px-4 text-base" disabled={isBusy} onClick={() => setIsConfirmingSubmit(true)}>
            {actions.submit.isPending ? 'Submitting…' : 'Submit test'}
          </button>
        )}
      </div>
      {actions.saveAnswer.error ? <FormAlert>{getErrorMessage(actions.saveAnswer.error)}</FormAlert> : null}
      {actions.submit.error ? <FormAlert>{getErrorMessage(actions.submit.error)}</FormAlert> : null}
    </div>
  )
}
