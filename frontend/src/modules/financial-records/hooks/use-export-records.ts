import { useMutation } from '@tanstack/react-query'
import type { RecordsRange } from '@shigjetademy/shared/financial-records'
import { financialRecordsApi } from '../api/financial-records-api'

/** Fetches the records as a CSV with the member's token; the component saves it */
export function useExportRecords(organizationId: string) {
  return useMutation({ mutationFn: ({ from, to }: RecordsRange) => financialRecordsApi.exportCsv({ organizationId, from, to }) })
}
