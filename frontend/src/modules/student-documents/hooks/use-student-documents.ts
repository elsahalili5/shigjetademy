import { useQuery } from '@tanstack/react-query'
import { studentDocumentsApi } from '../api/student-documents-api'
import { documentQueryKey } from '../utils/document-scope'
import type { DocumentScope } from '../utils/document-scope'

/** The student's documents, newest first */
export function useStudentDocuments({ organizationId, scope }: { organizationId: string; scope: DocumentScope }) {
  return useQuery({ queryKey: documentQueryKey({ organizationId, scope }), queryFn: () => studentDocumentsApi.list({ organizationId, scope }) })
}
