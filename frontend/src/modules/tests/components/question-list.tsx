import { Check } from 'lucide-react'
import type { TestQuestion } from '@shigjetademy/shared/tests'
import { QUESTION_KIND_LABELS } from '../utils/questions-form'

interface QuestionListProps {
  questions: TestQuestion[]
}

/** An online test's questions, read-only, with the correct options marked */
export function QuestionList({ questions }: QuestionListProps) {
  return (
    <ol>
      {questions.map((question, index) => (
        <li key={question.id} className="grid gap-2 border-b border-rule px-5 py-4 last:border-b-0">
          <p className="text-[0.9rem] text-ink-3">
            Question {index + 1} · {QUESTION_KIND_LABELS[question.kind]} · {question.points} {question.points === 1 ? 'point' : 'points'}
          </p>
          <p className="font-semibold whitespace-pre-wrap break-words">{question.prompt}</p>
          {question.options.length > 0 ? (
            <ul className="grid gap-1">
              {question.options.map((option) => (
                <li key={option.id} className={`flex items-center gap-2 ${option.is_correct ? 'font-semibold text-green-deep' : 'text-ink-2'}`}>
                  {option.is_correct ? <Check size={16} aria-label="Correct" /> : <span className="size-4" aria-hidden="true" />}
                  <span className="break-words">{option.label}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  )
}
