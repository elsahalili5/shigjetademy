import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ImportStudentRow } from '@shigjetademy/shared/student-import'
import { studentsApi } from '../api/students-api'
import { studentsQueryKey } from './use-students'

type ImportStudentsParams = {
  rows: ImportStudentRow[]
  /** Checks the rows and reports what would happen, changing nothing */
  isDryRun: boolean
}

/** Checks a spreadsheet's rows on the server, or imports those that pass; an import refreshes every student list */
export function useImportStudents(organizationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ rows, isDryRun }: ImportStudentsParams) => studentsApi.importRows({ organizationId, rows, dry_run: isDryRun }),
    onSuccess: (_result, { isDryRun }) => (isDryRun ? undefined : queryClient.invalidateQueries({ queryKey: studentsQueryKey(organizationId) })),
  })
}
