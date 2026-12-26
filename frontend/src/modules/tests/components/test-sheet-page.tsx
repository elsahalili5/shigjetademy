import { FileQuestion } from 'lucide-react'
import type { TestSheet } from '@shigjetademy/shared/tests'
import { isApiError } from '#/api/client'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SectionCard } from '#/components/SectionCard'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useFormatDateTime } from '#/lib/use-format-date'
import { useRecordResults } from '../hooks/use-record-results'
import { useTestSheet } from '../hooks/use-test-sheet'
import { getPointsLabel } from '../utils/points'
import { getResultsKey } from '../utils/results-form'
import { OnlineResultsSection } from './online-results-section'
import { OnlineTestFacts } from './online-test-window'
import { ResultsSheet } from './results-sheet'
import { TestQuestionsSection } from './test-questions-section'
import { useMessages } from '#/lib/i18n'
import { testSheetPageMessages } from './test-sheet-page.messages'

/** The group, and a paper test's day; an online test's times are in its facts panel */
const getSheetSubtitle = ({ sheet, heldAt }: { sheet: TestSheet; heldAt: string }) =>
  sheet.format === 'ONLINE' ? `${sheet.group.name} · ${sheet.group.course_name}` : `${sheet.group.name} · ${sheet.group.course_name} · ${heldAt}`

// A malformed id is refused as invalid; to the person it is a test that doesn't exist
const NOT_FOUND_STATUSES = [400, 404]

interface TestSheetPageProps {
  organizationId: string
  testId: string
}

/** One test for its setters: what was set, and every student of the group with their result */
export function TestSheetPage({ organizationId, testId }: TestSheetPageProps) {
  const m = useMessages(testSheetPageMessages)
  const formatDateTime = useFormatDateTime()
  const sheet = useTestSheet({ organizationId, testId })
  const recordResults = useRecordResults({ organizationId, testId })
  const isNotFound = isApiError(sheet.error) && NOT_FOUND_STATUSES.includes(sheet.error.response?.status ?? 0)

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader
        icon={FileQuestion}
        title={sheet.data?.title ?? m.test}
        subtitle={sheet.data ? getSheetSubtitle({ sheet: sheet.data, heldAt: formatDateTime(sheet.data.held_at) }) : m.aTestForA}
        backTo={{ to: '/dashboard/tests', label: m.backToTests }}
      />
      <div className="grid max-w-[980px] min-w-0 gap-5 *:min-w-0 px-[clamp(20px,3.4vw,44px)] pb-10">
        <TestSheetContent organizationId={organizationId} sheet={sheet.data} recordResults={recordResults} status={sheet.status} isNotFound={isNotFound} onRetry={() => void sheet.refetch()} />
      </div>
    </div>
  )
}

interface TestSheetContentProps {
  organizationId: string
  sheet?: TestSheet
  recordResults: ReturnType<typeof useRecordResults>
  status: 'pending' | 'error' | 'success'
  isNotFound: boolean
  onRetry: () => void
}

function TestSheetContent({ organizationId, sheet, recordResults, status, isNotFound, onRetry }: TestSheetContentProps) {
  const m = useMessages(testSheetPageMessages)
  if (!sheet) {
    if (isNotFound) return <EmptyMessage icon={FileQuestion} title={m.testNotFound} text={m.itMayHaveBeen} />
    if (status === 'error') return <LoadError what="test" onRetry={onRetry} />
    return <SkeletonRows />
  }

  if (sheet.format === 'ONLINE') {
    return (
      <>
        <OnlineTestFacts test={sheet} />
        {sheet.description ? <p className="whitespace-pre-wrap break-words">{sheet.description}</p> : null}
        <TestQuestionsSection organizationId={organizationId} test={sheet} />
        <OnlineResultsSection organizationId={organizationId} sheet={sheet} />
      </>
    )
  }
  return (
    <>
      <p className="flex flex-wrap gap-x-3 text-[0.93rem] text-ink-2">
        <span>{getPointsLabel(sheet.max_points)}</span>
      </p>
      {sheet.description ? <p className="whitespace-pre-wrap break-words">{sheet.description}</p> : null}
      <SectionCard title={m.results}>
        {sheet.rows.length === 0 ? (
          <EmptyMessage icon={FileQuestion} title={m.noStudentsInThis} text={m.studentsEnrolledInThe} />
        ) : (
          // Keyed by the test and every saved result, so a save or a refetch with someone else's results starts the sheet from what is saved now
          <ResultsSheet key={getResultsKey(sheet)} sheet={sheet} recordResults={recordResults} />
        )}
      </SectionCard>
    </>
  )
}
