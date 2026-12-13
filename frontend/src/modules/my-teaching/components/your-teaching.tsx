import { useState } from 'react'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { LecturerPerformanceReport } from '#/modules/lecturers/components/lecturer-performance-report'
import { useMyPerformance } from '../hooks/use-my-performance'

interface YourTeachingProps {
  organizationId: string
}

/** The lecturer's own teaching in a term, the same report staff see on their lecturer page */
export function YourTeaching({ organizationId }: YourTeachingProps) {
  const [termId, setTermId] = useState<string | null>(null)
  const performance = useMyPerformance({ organizationId, termId })

  return (
    // Named for the tab it sits under, which already says "Your teaching"
    <section className="grid min-w-0 gap-4" aria-label="Your teaching">
      <YourTeachingContent performance={performance} termId={termId} onTermPick={setTermId} />
    </section>
  )
}

interface YourTeachingContentProps {
  performance: ReturnType<typeof useMyPerformance>
  termId: string | null
  onTermPick: (termId: string) => void
}

function YourTeachingContent({ performance, termId, onTermPick }: YourTeachingContentProps) {
  if (performance.status === 'error' && !performance.data) return <LoadError what="your teaching" onRetry={() => void performance.refetch()} />
  if (!performance.data) return <SkeletonRows />
  return <LecturerPerformanceReport performance={performance.data} pickedTermId={termId} onTermPick={onTermPick} subject="you" />
}
