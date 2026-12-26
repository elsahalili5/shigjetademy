import { FileQuestion } from 'lucide-react'
import { isApiError } from '#/api/client'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useAttemptActions } from '../hooks/use-attempt-actions'
import { useStudentTest } from '../hooks/use-student-test'
import { AttemptOutcome } from './attempt-outcome'
import { AttemptTaker } from './attempt-taker'
import { TestStartCard } from './test-start-card'
import { useMessages } from '#/lib/i18n'
import { studentTestPageMessages } from './student-test-page.messages'

// A malformed id is refused as invalid, and a paper test has no attempt; to the student either is a test with nothing to take here
const NOT_FOUND_STATUSES = [400, 404, 409]

interface StudentTestPageProps {
  organizationId: string
  testId: string
}

/** An online test for its student: start it, take it, then see how it went */
export function StudentTestPage({ organizationId, testId }: StudentTestPageProps) {
  const m = useMessages(studentTestPageMessages)
  const view = useStudentTest({ organizationId, testId })
  const actions = useAttemptActions({ organizationId, testId })
  const isNotFound = isApiError(view.error) && NOT_FOUND_STATUSES.includes(view.error.response?.status ?? 0)
  const test = view.data?.test

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader
        icon={FileQuestion}
        title={test?.title ?? m.test}
        subtitle={test ? `${test.group.name} · ${test.group.course_name}` : m.anOnlineTest}
        backTo={{ to: '/dashboard/tests', label: m.backToTests }}
      />
      <div className="grid max-w-[860px] min-w-0 gap-5 *:min-w-0 px-[clamp(20px,3.4vw,44px)] pb-10">
        <StudentTestContent view={view} actions={actions} isNotFound={isNotFound} />
      </div>
    </div>
  )
}

interface StudentTestContentProps {
  view: ReturnType<typeof useStudentTest>
  actions: ReturnType<typeof useAttemptActions>
  isNotFound: boolean
}

function StudentTestContent({ view, actions, isNotFound }: StudentTestContentProps) {
  const m = useMessages(studentTestPageMessages)
  if (!view.data) {
    if (isNotFound) return <EmptyMessage icon={FileQuestion} title={m.testNotFound} text={m.itMayHaveBeen} />
    if (view.status === 'error') return <LoadError what="test" onRetry={() => void view.refetch()} />
    return <SkeletonRows />
  }
  const { attempt, test } = view.data
  if (!attempt) return <TestStartCard test={test} start={actions.start} />
  // Keyed by the start, so the answers typed start from what is saved
  if (attempt.status === 'IN_PROGRESS') return <AttemptTaker key={attempt.started_at} attempt={attempt} actions={actions} onTimeUp={() => void view.refetch()} />
  return <AttemptOutcome view={view.data} />
}
