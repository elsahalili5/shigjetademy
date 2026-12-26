import type { ReactNode } from 'react'
import type { TestAnswer, TestQuestionKind } from '@shigjetademy/shared/tests'
import { getPointsCountLabel } from '../utils/points'
import { QUESTION_KIND_LABELS } from '../utils/questions-form'
import { OptionLetter } from './option-letter'
import { TestBadge } from './test-badge'
import type { TestBadgeTone } from './test-badge'
import { useMessages, localized } from '#/lib/i18n'
import { answerReviewMessages } from './answer-review.messages'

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
  /** Said in place of the mark while there is none, like "To mark" for a lecturer */
  unmarkedLabel: string
  /** The marking fields, for a lecturer marking a written answer */
  children?: ReactNode
}

type MarkBadge = {
  label: string
  tone: TestBadgeTone
}

/** Full points green, some kraft, none coral; no mark yet muted */
const getMarkBadge = ({ awarded, points, unmarkedLabel }: { awarded: number | null; points: number; unmarkedLabel: string }): MarkBadge => {
  if (awarded === null) return { label: unmarkedLabel, tone: 'muted' }
  const label = `${awarded} / ${getPointsCountLabel(points)}`
  if (awarded === points) return { label, tone: 'green' }
  if (awarded === 0) return { label, tone: 'coral' }
  return { label, tone: 'kraft' }
}

/** One question with the student's answer, the correct options where known, and its mark */
export function AnswerReview({ number, question, answer, unmarkedLabel, children }: AnswerReviewProps) {
  const m = useMessages(answerReviewMessages)
  const selected = new Set(answer?.selected_option_ids ?? [])
  const correct = new Set(question.correctOptionIds ?? [])
  // A question left unanswered scores 0, once the marks may be shown
  const awarded = answer ? answer.awarded_points : question.correctOptionIds ? 0 : null
  const mark = getMarkBadge({ awarded, points: question.points, unmarkedLabel })

  return (
    <li className="grid gap-3 border-b border-rule px-5 py-5 last:border-b-0">
      <div className="flex flex-wrap items-start gap-3">
        <span className="grid size-8 flex-none place-items-center rounded-full bg-mist font-data text-[0.9rem] font-semibold">{number}</span>
        <div className="grid min-w-0 flex-1 basis-48 gap-0.5 pt-1">
          <p className="font-semibold whitespace-pre-wrap break-words">{question.prompt}</p>
          <p className="text-[0.88rem] text-ink-3">{QUESTION_KIND_LABELS[question.kind]}</p>
        </div>
        <TestBadge tone={mark.tone}>{mark.label}</TestBadge>
      </div>
      <div className="grid gap-3 sm:pl-11">
        {question.kind === 'WRITTEN' ? (
          <p className="rounded-xl border border-rule bg-haze px-3.5 py-3 whitespace-pre-wrap break-words">{answer?.text?.trim() ? answer.text : <span className="text-ink-3">{m.noAnswer}</span>}</p>
        ) : (
          <ul className="grid gap-1.5">
            {question.options.map((option, index) => (
              <ReviewedOption key={option.id} index={index} label={option.label} isChosen={selected.has(option.id)} isCorrect={question.correctOptionIds ? correct.has(option.id) : null} />
            ))}
          </ul>
        )}
        {answer?.feedback ? (
          <p className="rounded-xl bg-green-wash px-3.5 py-2.5 text-[0.95rem] whitespace-pre-wrap break-words">
            <span className="font-semibold">{m.note} </span>
            {answer.feedback}
          </p>
        ) : null}
        {children}
      </div>
    </li>
  )
}

interface ReviewedOptionProps {
  index: number
  label: string
  isChosen: boolean
  /** Null while the correct options are hidden */
  isCorrect: boolean | null
}

/** Correct options stand out, then the student's own choice */
const getOptionTone = ({ isChosen, isCorrect }: Pick<ReviewedOptionProps, 'isChosen' | 'isCorrect'>) => {
  if (isCorrect) return 'border-green-deep/40 bg-green-wash'
  if (isChosen && isCorrect === false) return 'border-coral-deep/40 bg-coral-wash'
  if (isChosen) return 'border-ink/30 bg-mist'
  return 'border-rule'
}

const REVIEW_COPY = localized({
  en: { yourCorrect: 'Your answer · correct', yourWrong: 'Your answer · not correct', yours: 'Your answer', correct: 'Correct answer', toMark: 'To mark' },
  sq: { yourCorrect: 'Përgjigjja juaj · e saktë', yourWrong: 'Përgjigjja juaj · e pasaktë', yours: 'Përgjigjja juaj', correct: 'Përgjigjja e saktë', toMark: 'Për t’u vlerësuar' },
})

const getOptionNote = ({ isChosen, isCorrect }: Pick<ReviewedOptionProps, 'isChosen' | 'isCorrect'>) => {
  if (isChosen && isCorrect) return REVIEW_COPY.yourCorrect
  if (isChosen && isCorrect === false) return REVIEW_COPY.yourWrong
  if (isChosen) return REVIEW_COPY.yours
  if (isCorrect) return REVIEW_COPY.correct
  return null
}

const getLetterTone = ({ isChosen, isCorrect }: Pick<ReviewedOptionProps, 'isChosen' | 'isCorrect'>) => {
  if (isCorrect) return 'correct' as const
  if (isChosen) return 'chosen' as const
  return 'plain' as const
}

function ReviewedOption({ index, label, isChosen, isCorrect }: ReviewedOptionProps) {
  const note = getOptionNote({ isChosen, isCorrect })
  return (
    <li className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${getOptionTone({ isChosen, isCorrect })}`}>
      <OptionLetter index={index} tone={getLetterTone({ isChosen, isCorrect })} />
      <span className="min-w-0 flex-1 break-words">{label}</span>
      {note ? <span className="text-[0.85rem] font-semibold text-ink-2">{note}</span> : null}
    </li>
  )
}
