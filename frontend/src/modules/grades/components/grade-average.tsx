import type { GradeAverage as GradeAverageValue } from '@shigjetademy/shared/grades'
import { formatGradeAverage } from '../utils/format-grade-average'
import { useMessages } from '#/lib/i18n'
import { gradeAverageMessages } from './grade-average.messages'

interface GradeAverageProps {
  average: GradeAverageValue | null
}

/** The running average of marked work, or a dash before anything is marked */
export function GradeAverage({ average }: GradeAverageProps) {
  const m = useMessages(gradeAverageMessages)
  if (!average) return <span className="text-ink-3">—</span>
  return (
    <span className="font-semibold tabular-nums" title={m.pointsOf({ points: average.points, maxPoints: average.max_points })}>
      {formatGradeAverage(average)}
    </span>
  )
}
