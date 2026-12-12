import type { Test } from '@shigjetademy/shared/tests'
import { useFormatDateTime } from '#/lib/use-format-date'
import { getPointsLabel, getQuestionCountLabel, getTimeLimitLabel } from '../utils/points'

interface OnlineTestWindowProps {
  test: Test
}

/** When an online test opens and closes, its time limit, and its questions and points */
export function OnlineTestWindow({ test }: OnlineTestWindowProps) {
  const formatDateTime = useFormatDateTime()
  return (
    <p className="flex flex-wrap gap-x-3 text-[0.93rem] text-ink-2">
      <span>Online</span>
      <span>
        <time dateTime={test.held_at}>{formatDateTime(test.held_at)}</time>
        {test.closes_at ? (
          <>
            {' – '}
            <time dateTime={test.closes_at}>{formatDateTime(test.closes_at)}</time>
          </>
        ) : null}
      </span>
      <span>{getTimeLimitLabel(test.time_limit_minutes)}</span>
      <span>{getQuestionCountLabel(test.question_count)}</span>
      <span>{getPointsLabel(test.max_points)}</span>
    </p>
  )
}
