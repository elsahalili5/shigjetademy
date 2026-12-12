import { useId } from 'react'
import { TEST_ANSWER_MAX_LENGTH } from '@shigjetademy/shared/tests'
import type { StudentTestQuestion } from '@shigjetademy/shared/tests'
import { INPUT_CLASS } from '#/modules/auth/components/auth-field'
import type { AnswerDraft } from '../utils/attempt-drafts'

interface AnswerInputProps {
  number: number
  question: StudentTestQuestion
  draft: AnswerDraft
  isDisabled: boolean
  onToggleOption: (optionId: string) => void
  onTextChange: (text: string) => void
  onTextBlur: () => void
}

/** One question to answer: options to choose from, or a box to write in */
export function AnswerInput({ number, question, draft, isDisabled, onToggleOption, onTextChange, onTextBlur }: AnswerInputProps) {
  const ids = { prompt: useId(), text: useId() }
  const isSingle = question.kind === 'SINGLE_CHOICE'

  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <p className="text-[0.9rem] text-ink-3">
          Question {number} · {question.points} {question.points === 1 ? 'point' : 'points'}
          {question.kind === 'MULTIPLE_CHOICE' ? ' · choose every correct option' : null}
        </p>
        <p id={ids.prompt} className="text-[1.1rem] font-semibold whitespace-pre-wrap break-words">
          {question.prompt}
        </p>
      </div>
      {question.kind === 'WRITTEN' ? (
        <div className="grid gap-1.5">
          <label htmlFor={ids.text} className="text-[0.987rem] font-[650]">
            Your answer
          </label>
          <textarea
            id={ids.text}
            className={`${INPUT_CLASS} min-h-[180px] resize-y py-3`}
            maxLength={TEST_ANSWER_MAX_LENGTH}
            value={draft.text}
            disabled={isDisabled}
            onChange={(event) => onTextChange(event.target.value)}
            onBlur={onTextBlur}
          />
        </div>
      ) : (
        <fieldset className="grid gap-2" aria-labelledby={ids.prompt}>
          {question.options.map((option) => (
            <label key={option.id} className="flex items-center gap-3 rounded-xl border border-rule px-3.5 py-3 hover:bg-mist has-checked:border-green-deep has-checked:bg-green-wash">
              <input
                type={isSingle ? 'radio' : 'checkbox'}
                name={question.id}
                className="size-4 accent-green-deep"
                checked={draft.selected.includes(option.id)}
                disabled={isDisabled}
                onChange={() => onToggleOption(option.id)}
              />
              <span className="break-words">{option.label}</span>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  )
}
