import type { ReactNode } from 'react'
import { Check, X } from 'lucide-react'
import type { TestAnswer, TestQuestionKind } from '@shigjetademy/shared/tests'
import { QUESTION_KIND_LABELS } from '../utils/questions-form'

/** A question as either side reviews it: the correct options are known only once they may be shown */
export type ReviewedQuestion = {
  id: string
  kind: TestQuestionKind
  prompt: string
  points: number
  options: { id: string; label: string }[]
  correctOptionIds: string[] | null
}

interface AnswerReviewProps {
  number: number
  question: ReviewedQuestion
  answer: TestAnswer | undefined
  /** The marking fields, for a lecturer marking a written answer */
  children?: ReactNode
}

/** One question with the student's answer, the correct options where known, and its mark */
export function AnswerReview({ number, question, answer, children }: AnswerReviewProps) {
  const selected = new Set(answer?.selected_option_ids ?? [])
  const correct = new Set(question.correctOptionIds ?? [])
  const isMarked = answer?.awarded_points !== null && answer?.awarded_points !== undefined

  return (
    <li className="grid gap-2 border-b border-rule px-5 py-4 last:border-b-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[0.9rem] text-ink-3">
          Question {number} · {QUESTION_KIND_LABELS[question.kind]}
        </p>
        <p className="font-data text-[0.9rem] font-semibold">{isMarked ? `${answer?.awarded_points} / ${question.points}` : `– / ${question.points}`}</p>
      </div>
      <p className="font-semibold whitespace-pre-wrap break-words">{question.prompt}</p>
      {question.kind === 'WRITTEN' ? (
        <p className="rounded-xl bg-mist px-3.5 py-3 whitespace-pre-wrap break-words">{answer?.text?.trim() ? answer.text : <span className="text-ink-3">No answer</span>}</p>
      ) : (
        <ul className="grid gap-1">
          {question.options.map((option) => (
            <ReviewedOption key={option.id} label={option.label} isChosen={selected.has(option.id)} isCorrect={question.correctOptionIds ? correct.has(option.id) : null} />
          ))}
        </ul>
      )}
      {answer?.feedback ? <p className="text-[0.95rem] whitespace-pre-wrap break-words text-ink-2">{answer.feedback}</p> : null}
      {children}
    </li>
  )
}

interface ReviewedOptionProps {
  label: string
  isChosen: boolean
  /** Null while the correct options are hidden */
  isCorrect: boolean | null
}

/** Correct options stand out, then the student's own choice */
const getOptionTone = ({ isChosen, isCorrect }: Omit<ReviewedOptionProps, 'label'>) => {
  if (isCorrect) return 'border-green-deep bg-green-wash'
  if (isChosen) return 'border-rule-strong bg-mist'
  return 'border-rule'
}

function ReviewedOption({ label, isChosen, isCorrect }: ReviewedOptionProps) {
  return (
    <li className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${getOptionTone({ isChosen, isCorrect })}`}>
      <span className="flex-1 break-words">{label}</span>
      {isChosen ? <span className="text-[0.87rem] font-semibold text-ink-2">Your answer</span> : null}
      {isCorrect ? <Check size={16} className="text-green-deep" aria-label="Correct" /> : null}
      {isCorrect === false && isChosen ? <X size={16} className="text-coral-deep" aria-label="Not correct" /> : null}
    </li>
  )
}
