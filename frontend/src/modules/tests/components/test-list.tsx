import { FileQuestion } from 'lucide-react'
import type { Test } from '@shigjetademy/shared/tests'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { TestItem } from './test-item'
import { useMessages } from '#/lib/i18n'
import { testListMessages } from './test-list.messages'

interface TestListProps {
  organizationId: string
  timeZone: string
  status: 'pending' | 'error' | 'success'
  tests?: Test[]
  onRetry: () => void
}

/** The chosen group's tests, soonest first */
export function TestList({ organizationId, timeZone, status, tests, onRetry }: TestListProps) {
  const m = useMessages(testListMessages)
  if (status === 'error') return <LoadError what="tests" onRetry={onRetry} />
  if (!tests) return <SkeletonRows />
  if (tests.length === 0) return <EmptyMessage icon={FileQuestion} title={m.noTestsHereYet} text={m.testsSetForThis} />
  return (
    <ul className="rounded-card border border-rule" aria-label={m.tests}>
      {tests.map((test) => (
        <TestItem key={test.id} organizationId={organizationId} test={test} timeZone={timeZone} />
      ))}
    </ul>
  )
}
