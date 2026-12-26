import type { TestQuestion } from '@shigjetademy/shared/tests'
import { getPointsCountLabel } from '../utils/points'
import { QUESTION_KIND_LABELS } from '../utils/questions-form'
import { OptionLetter } from './option-letter'
import { TestBadge } from './test-badge'
import { useMessages } from '#/lib/i18n'
import { questionListMessages } from './question-list.messages'

interface QuestionListProps {
  questions: TestQuestion[]
}

/** An online test's questions, read-only, with the correct options marked */
export function QuestionList({ questions }: QuestionListProps) {
  const m = useMessages(questionListMessages)
  return (
    <ol>
      {questions.map((question, index) => (
        <li key={question.id} className="grid gap-3 border-b border-rule px-5 py-5 last:border-b-0">
          <div className="flex flex-wrap items-start gap-3">
            <span className="grid size-8 flex-none place-items-center rounded-full bg-mist font-data text-[0.9rem] font-semibold">{index + 1}</span>
            <p className="min-w-0 flex-1 basis-48 pt-1 font-semibold whitespace-pre-wrap break-words">{question.prompt}</p>
            <div className="flex items-center gap-2 pt-0.5">
              <TestBadge tone="muted">{QUESTION_KIND_LABELS[question.kind]}</TestBadge>
              <span className="text-[0.9rem] font-semibold text-ink-2 whitespace-nowrap">{getPointsCountLabel(question.points)}</span>
            </div>
          </div>
          {question.options.length > 0 ? (
            <ul className="grid gap-1.5 pl-11">
              {question.options.map((option, optionIndex) => (
                <li key={option.id} className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${option.is_correct ? 'border-green-deep/40 bg-green-wash' : 'border-rule'}`}>
                  <OptionLetter index={optionIndex} tone={option.is_correct ? 'correct' : 'plain'} />
                  <span className="min-w-0 flex-1 break-words">{option.label}</span>
                  {option.is_correct ? <span className="text-[0.85rem] font-semibold text-green-deep">{m.correct}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="pl-11 text-[0.93rem] text-ink-3">{m.studentsWriteTheirAnswer}</p>
          )}
        </li>
      ))}
    </ol>
  )
}
