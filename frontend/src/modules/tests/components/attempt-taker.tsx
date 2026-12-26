import { useRef, useState } from 'react'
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
import { useMessages } from '#/lib/i18n'
import { attemptTakerMessages } from './attempt-taker.messages'

/** The countdown turns urgent in the last five minutes */
const URGENT_SECONDS = 300

/** A written answer saves this long after the student stops typing */
const AUTOSAVE_MS = 1500

/** In the last seconds it saves sooner, so little is lost when time runs out */
const LAST_SECONDS = 15

const LAST_SECONDS_AUTOSAVE_MS = 300

interface AttemptTakerProps {
  attempt: StudentAttempt
  actions: ReturnType<typeof useAttemptActions>
  /** Reads the attempt again once its time is up, when the server counts it as submitted */
  onTimeUp: () => void
}

/** Taking the test: one question at a time with the clock running; choices save as they are made, and written answers as the student pauses typing and when they leave the box */
export function AttemptTaker({ attempt, actions, onTimeUp }: AttemptTakerProps) {
  const m = useMessages(attemptTakerMessages)
  const [drafts, setDrafts] = useState(() => toAnswerDrafts(attempt))
  const [index, setIndex] = useState(0)
  const [isConfirmingSubmit, setIsConfirmingSubmit] = useState(false)
  const remaining = useRemainingSeconds(attempt.deadline_at)
  const question = attempt.questions[index]
  const answeredCount = attempt.questions.filter((item) => isAnswered(getDraft({ drafts, questionId: item.id }))).length
  // A save in flight doesn't block the buttons: leaving a written answer saves it on blur, and the click that caused the blur must still land
  const isBusy = actions.submit.isPending
  // Saves run one after another, so a quick change of mind is never overtaken by an older save
  const saveQueue = useRef<Promise<boolean>>(Promise.resolve(true))
  // The written text last sent per question, so the same text isn't sent twice
  const sentTexts = useRef(new Map(attempt.answers.map((answer) => [answer.question_id, answer.text ?? ''])))
  const autosaveTimer = useRef<number | undefined>(undefined)

  /** Queues a save; false when it failed, which the save's error line shows */
  const enqueueSave = (questionId: string, draft: AnswerDraft) => {
    const next = saveQueue.current.then(async () => {
      try {
        await actions.saveAnswer.mutateAsync({ questionId, input: { selected_option_ids: draft.selected, text: draft.text } })
        return true
      } catch {
        return false
      }
    })
    saveQueue.current = next
    return next
  }

  /** Sends a written answer typed since it was last sent, then waits for every queued save */
  const saveWrittenIfChanged = (questionId: string, draft: AnswerDraft) => {
    window.clearTimeout(autosaveTimer.current)
    if (draft.text === (sentTexts.current.get(questionId) ?? '')) return saveQueue.current
    sentTexts.current.set(questionId, draft.text)
    return enqueueSave(questionId, draft).then((isSaved) => {
      // A failed save is sent again next time
      if (!isSaved) sentTexts.current.delete(questionId)
      return isSaved
    })
  }

  const saveCurrentWritten = () => {
    if (!question || question.kind !== 'WRITTEN') return saveQueue.current
    return saveWrittenIfChanged(question.id, getDraft({ drafts, questionId: question.id }))
  }

  const handleToggleOption = (optionId: string) => {
    if (!question) return
    const current = getDraft({ drafts, questionId: question.id })
    const selected = toggleOption({ question, selected: current.selected, optionId })
    setDrafts({ ...drafts, [question.id]: { ...current, selected } })
    void enqueueSave(question.id, { selected, text: '' })
  }

  const handleTextChange = (text: string) => {
    if (!question) return
    const draft = { ...getDraft({ drafts, questionId: question.id }), text }
    setDrafts({ ...drafts, [question.id]: draft })
    window.clearTimeout(autosaveTimer.current)
    const questionId = question.id
    autosaveTimer.current = window.setTimeout(() => void saveWrittenIfChanged(questionId, draft), remaining <= LAST_SECONDS ? LAST_SECONDS_AUTOSAVE_MS : AUTOSAVE_MS)
  }

  // A failed save keeps the student on the question, so the answer isn't lost
  const handleGoTo = async (next: number) => {
    if (await saveCurrentWritten()) setIndex(next)
  }

  const handleSubmit = async () => {
    setIsConfirmingSubmit(false)
    if (await saveCurrentWritten()) actions.submit.mutate()
  }

  if (remaining === 0) {
    return (
      <div className="grid gap-3 rounded-card border border-rule px-5 py-5" role="status">
        <p className="font-semibold">{m.timeIsUp}</p>
        <p className="text-ink-2">{m.yourSavedAnswersAre}</p>
        <button type="button" className="button button--primary min-h-10 w-fit px-4 text-base" onClick={onTimeUp}>
          {m.seeYourTest}
        </button>
      </div>
    )
  }

  if (!question) return null

  return (
    <div className="grid gap-5">
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-card border border-rule bg-white px-5 py-3 shadow-[0_6px_18px_-12px_rgb(0_0_0/0.25)]">
        <div className="grid min-w-40 flex-1 gap-1.5">
          <p className="text-[0.93rem] text-ink-2">
            <span className="font-semibold text-ink">
              {answeredCount} of {attempt.questions.length}
            </span>{' '}
            answered
          </p>
          <div className="h-1.5 max-w-64 overflow-hidden rounded-full bg-mist" aria-hidden="true">
            <div className="h-full rounded-full bg-green-deep transition-[width] duration-300 ease-out" style={{ width: `${(answeredCount / attempt.questions.length) * 100}%` }} />
          </div>
        </div>
        <p
          className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[1.05rem] font-semibold tabular-nums ${remaining <= URGENT_SECONDS ? 'bg-coral-wash text-coral-deep' : 'bg-mist text-ink'}`}
          role="timer"
          aria-label={m.timeLeft}
        >
          <Clock size={17} aria-hidden="true" />
          {getCountdownLabel(remaining)}
        </p>
      </div>

      <nav aria-label={m.questions}>
        <ol className="flex flex-wrap gap-2">
          {attempt.questions.map((item, itemIndex) => {
            const isCurrent = itemIndex === index
            const isDone = isAnswered(getDraft({ drafts, questionId: item.id }))
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`grid size-10 place-items-center rounded-xl border font-semibold ${isCurrent ? 'border-green-deep bg-green-deep text-white' : 'border-rule'} ${isDone && !isCurrent ? 'bg-green-wash' : ''}`}
                  aria-label={m.questionItem({ number: itemIndex + 1, isDone })}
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

      <section className="rounded-card border border-rule px-5 py-5" aria-label={m.question(index + 1)}>
        <AnswerInput
          number={index + 1}
          question={question}
          draft={getDraft({ drafts, questionId: question.id })}
          isDisabled={actions.submit.isPending}
          onToggleOption={handleToggleOption}
          onTextChange={handleTextChange}
          onTextBlur={() => void saveCurrentWritten()}
        />
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="button button--ghost min-h-10 px-4 text-base" disabled={index === 0 || isBusy} onClick={() => void handleGoTo(index - 1)}>
          {m.previous}
        </button>
        <button type="button" className="button button--ghost min-h-10 px-4 text-base" disabled={index === attempt.questions.length - 1 || isBusy} onClick={() => void handleGoTo(index + 1)}>
          {m.next}
        </button>
        <span className="flex-1" />
        <p className="text-[0.93rem] text-ink-3" role="status">
          {actions.saveAnswer.isPending ? m.saving : null}
        </p>
        {isConfirmingSubmit ? (
          <ConfirmGroup
            label={m.finishTest}
            question={answeredCount < attempt.questions.length ? `${attempt.questions.length - answeredCount} unanswered. Finish anyway?` : m.finishAnswersCanT}
            confirmLabel={m.finish}
            onConfirm={() => void handleSubmit()}
            onCancel={() => setIsConfirmingSubmit(false)}
          />
        ) : (
          <button type="button" className="button button--primary min-h-10 px-4 text-base" disabled={isBusy} onClick={() => setIsConfirmingSubmit(true)}>
            {actions.submit.isPending ? m.finishing : m.finishTest}
          </button>
        )}
      </div>
      {actions.saveAnswer.error ? <FormAlert>{getErrorMessage(actions.saveAnswer.error)}</FormAlert> : null}
      {actions.submit.error ? <FormAlert>{getErrorMessage(actions.submit.error)}</FormAlert> : null}
    </div>
  )
}
