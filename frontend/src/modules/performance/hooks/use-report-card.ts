import { useQuery } from '@tanstack/react-query'
import { performanceApi } from '../api/performance-api'
import type { ReportCardSource } from '../api/performance-api'
import { performanceQueryKeys } from '../utils/query-keys'

type UseReportCardParams = {
  organizationId: string
  source: ReportCardSource
  /** Without one, the server picks the term that holds today */
  termId: string | null
}

/** A student's report card for one term: per group, the lecturer, average, marked and missing work and attendance */
export function useReportCard({ organizationId, source, termId }: UseReportCardParams) {
  const owner = source.kind === 'MINE' ? 'mine' : `${source.kind.toLowerCase()}:${source.studentId}`
  return useQuery({
    queryKey: performanceQueryKeys.reportCard({ organizationId, owner, termId }),
    queryFn: () => performanceApi.getReportCard({ organizationId, source, termId }),
  })
}
