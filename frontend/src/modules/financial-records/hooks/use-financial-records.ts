import { useQuery } from '@tanstack/react-query'
import type { RecordsRange } from '@shigjetademy/shared/financial-records'
import { financialRecordsApi } from '../api/financial-records-api'
import { financialRecordQueryKeys } from '../utils/query-keys'

type UseFinancialRecordsParams = RecordsRange & {
  organizationId: string
}

/** The organization's payments, refunds and expenses between two days, with totals per currency */
export function useFinancialRecords({ organizationId, from, to }: UseFinancialRecordsParams) {
  return useQuery({ queryKey: financialRecordQueryKeys.range({ organizationId, from, to }), queryFn: () => financialRecordsApi.get({ organizationId, from, to }) })
}
