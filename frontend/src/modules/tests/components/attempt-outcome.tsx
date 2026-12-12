import type { StudentTestView } from '@shigjetademy/shared/tests'
import { SectionCard } from '#/components/SectionCard'
import { useFormatDateTime } from '#/lib/use-format-date'
import { getPointsCountLabel, getResultPointsLabel } from '../utils/points'
import { AnswerReview } from './answer-review'
import { TestBadge } from './test-badge'

interface AttemptOutcomeProps {
  view: StudentTestView
}

/** After submitting: a note until the results are released, then the student's points, answers, marks and the correct options */
export function AttemptOutcome({ view }: AttemptOutcomeProps) {
  const formatDateTime = useFormatDateTime()
  const { attempt, result, test } = view
  if (!attempt) return null

  return (
    <div className="grid gap-5">
      <div className="grid gap-2 rounded-card border border-rule px-5 py-4">
        <TestBadge tone={test.released_at ? 'green' : 'muted'}>{test.released_at ? 'Results released' : 'Submitted'}</TestBadge>
        {result && result.points !== null ? <p className="text-[1.5rem] font-semibold tabular-nums">{getResultPointsLabel({ points: result.points, maxPoints: test.max_points })}</p> : null}
        <p className="text-ink-2">
          {attempt.submitted_at ? <>Handed in {formatDateTime(attempt.submitted_at)}. </> : null}
          {test.released_at ? null : 'Your result shows here once your lecturer releases it.'}
        </p>
      </div>
      <SectionCard title="Your answers">
        <ol>
          {attempt.questions.map((question, index) => (
            <AnswerReview
              key={question.id}
              number={index + 1}
              question={{ ...question, correctOptionIds: question.correct_option_ids }}
              answer={attempt.answers.find((answer) => answer.question_id === question.id)}
              unmarkedLabel={test.released_at ? 'Not marked' : getPointsCountLabel(question.points)}
            />
          ))}
        </ol>
      </SectionCard>
    </div>
  )
}
