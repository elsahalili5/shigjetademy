import type { StudentGroupGrades } from '@shigjetademy/shared/grades'
import { formatPercent } from '#/lib/format-number'
import { getTermAverage, isBelowPassMark } from '../utils/report-charts'
import { BelowPassMarkFlag } from './below-pass-mark-flag'
import { useMessages } from '#/lib/i18n'
import { overallAverageMessages } from './overall-average.messages'

interface OverallAverageProps {
  groups: StudentGroupGrades[]
}

/** One student's marked work across all their groups as a single average, flagged under the pass mark */
export function OverallAverage({ groups }: OverallAverageProps) {
  const m = useMessages(overallAverageMessages)
  const average = getTermAverage(groups)
  // Only groups with marked work make up the average
  const averagedGroupCount = groups.filter((group) => !!group.average).length

  return (
    <div className="grid gap-1">
      <p className="text-ink-2">{m.overallAverage}</p>
      <p className="text-[3.25rem] leading-none font-semibold">{average ? formatPercent(average.percent) : '—'}</p>
      <p className="text-ink-3">{average ? m.pointsAcross({ points: average.points, max: average.max_points, groups: averagedGroupCount }) : m.nothing}</p>
      {average && isBelowPassMark(average) ? (
        <p className="mt-1">
          <BelowPassMarkFlag />
        </p>
      ) : null}
    </div>
  )
}
