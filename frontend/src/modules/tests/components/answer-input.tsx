import { useId } from 'react'
import { TEST_ANSWER_MAX_LENGTH } from '@shigjetademy/shared/tests'
import type { StudentTestQuestion } from '@shigjetademy/shared/tests'
import { INPUT_CLASS } from '#/modules/auth/components/auth-field'
import type { AnswerDraft } from '../utils/attempt-drafts'
import { getPointsCountLabel } from '../utils/points'
import { QUESTION_KIND_LABELS } from '../utils/questions-form'
import { OptionLetter } from './option-letter'
import { TestBadge } from './test-badge'
import { useMessages } from '#/lib/i18n'
import { answerInputMessages } from './answer-input.messages'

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
  const m = useMessages(answerInputMessages)
  const ids = { prompt: useId(), text: useId() }
  const isSingle = question.kind === 'SINGLE_CHOICE'

  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2 text-[0.9rem] text-ink-3">
          <span className="font-semibold text-ink-2">{m.question(number)}</span>
          <TestBadge tone="muted">{QUESTION_KIND_LABELS[question.kind]}</TestBadge>
          <span>{getPointsCountLabel(question.points)}</span>
        </div>
        <p id={ids.prompt} className="text-[1.2rem] leading-snug font-semibold whitespace-pre-wrap break-words">
          {question.prompt}
        </p>
        {question.kind === 'MULTIPLE_CHOICE' ? <p className="text-[0.93rem] text-ink-2">{m.chooseEveryCorrectOption}</p> : null}
      </div>
      {question.kind === 'WRITTEN' ? (
        <div className="grid gap-1.5">
          <label htmlFor={ids.text} className="text-[0.987rem] font-[650]">
            {m.yourAnswer}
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
          {question.options.map((option, index) => {
            const isChecked = draft.selected.includes(option.id)
            return (
              <label
                key={option.id}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-rule px-3.5 py-3 transition-colors duration-150 hover:border-rule-strong hover:bg-haze has-checked:border-green-deep has-checked:bg-green-wash has-focus-visible:outline-2 has-focus-visible:outline-green-deep"
              >
                <input type={isSingle ? 'radio' : 'checkbox'} name={question.id} className="sr-only" checked={isChecked} disabled={isDisabled} onChange={() => onToggleOption(option.id)} />
                <OptionLetter index={index} tone={isChecked ? 'correct' : 'plain'} />
                <span className="min-w-0 flex-1 break-words">{option.label}</span>
              </label>
            )
          })}
        </fieldset>
      )}
    </div>
  )
}
