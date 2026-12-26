import { useState } from 'react'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { LecturerPerformanceReport } from '#/modules/lecturers/components/lecturer-performance-report'
import { useMyPerformance } from '../hooks/use-my-performance'
import { useMessages } from '#/lib/i18n'
import { yourTeachingMessages } from './your-teaching.messages'

interface YourTeachingProps {
  organizationId: string
}

/** The lecturer's own teaching in a term, the same report staff see on their lecturer page */
export function YourTeaching({ organizationId }: YourTeachingProps) {
  const m = useMessages(yourTeachingMessages)
  const [termId, setTermId] = useState<string | null>(null)
  const performance = useMyPerformance({ organizationId, termId })

  return (
    // Named for the tab it sits under, which already says m.yourTeaching
    <section className="grid min-w-0 gap-4" aria-label={m.yourTeaching}>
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
  const m = useMessages(yourTeachingMessages)
  if (performance.status === 'error' && !performance.data) return <LoadError what={m.yourTeaching2} onRetry={() => void performance.refetch()} />
  if (!performance.data) return <SkeletonRows />
  return <LecturerPerformanceReport performance={performance.data} pickedTermId={termId} onTermPick={onTermPick} subject="you" />
}
