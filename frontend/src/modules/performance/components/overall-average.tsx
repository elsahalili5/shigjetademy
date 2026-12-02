import type { StudentGroupGrades } from '@shigjetademy/shared/grades'
import { formatPercent } from '#/lib/format-number'
import { getTermAverage, isBelowPassMark } from '../utils/report-charts'
import { BelowPassMarkFlag } from './below-pass-mark-flag'

interface OverallAverageProps {
  groups: StudentGroupGrades[]
}

/** One student's marked work across all their groups as a single average, flagged under the pass mark */
export function OverallAverage({ groups }: OverallAverageProps) {
  const average = getTermAverage(groups)
  // Only groups with marked work make up the average
  const averagedGroupCount = groups.filter((group) => !!group.average).length

  return (
    <div className="grid gap-1">
      <p className="text-ink-2">Overall average</p>
      <p className="text-[3.25rem] leading-none font-semibold">{average ? formatPercent(average.percent) : '—'}</p>
      <p className="text-ink-3">{average ? `${average.points} of ${average.max_points} points across ${averagedGroupCount === 1 ? 'one group' : `${averagedGroupCount} groups`}` : 'Nothing marked yet.'}</p>
      {average && isBelowPassMark(average) ? (
        <p className="mt-1">
          <BelowPassMarkFlag />
        </p>
      ) : null}
    </div>
  )
}
