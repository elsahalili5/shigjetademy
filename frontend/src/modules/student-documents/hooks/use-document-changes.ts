import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { StudentDocument, StudentDocumentDetailsInput } from '@shigjetademy/shared/student-documents'
import { studentDocumentsApi } from '../api/student-documents-api'
import { documentQueryKey } from '../utils/document-scope'
import type { DocumentScope } from '../utils/document-scope'

type UseDocumentChangesParams = {
  organizationId: string
  scope: DocumentScope
}

/** Uploading, changing, removing and downloading the scope's documents; each change goes straight into the cached list */
export function useDocumentChanges({ organizationId, scope }: UseDocumentChangesParams) {
  const queryClient = useQueryClient()
  const key = documentQueryKey({ organizationId, scope })
  const setList = (change: (documents: StudentDocument[]) => StudentDocument[]) => queryClient.setQueryData<StudentDocument[]>(key, (documents) => (documents ? change(documents) : documents))

  const upload = useMutation({
    mutationFn: ({ details, file }: { details: StudentDocumentDetailsInput; file: File }) => studentDocumentsApi.upload({ organizationId, scope, details, file }),
    onSuccess: (document) => setList((documents) => [document, ...documents]),
  })
  const update = useMutation({
    mutationFn: ({ documentId, details }: { documentId: string; details: StudentDocumentDetailsInput }) => studentDocumentsApi.update({ organizationId, scope, documentId, details }),
    onSuccess: (document) => setList((documents) => documents.map((item) => (item.id === document.id ? document : item))),
  })
  const remove = useMutation({
    mutationFn: (documentId: string) => studentDocumentsApi.remove({ organizationId, scope, documentId }),
    onSuccess: ({ id }) => setList((documents) => documents.filter((item) => item.id !== id)),
  })
  const download = useMutation({ mutationFn: (documentId: string) => studentDocumentsApi.download({ organizationId, scope, documentId }) })

  return { upload, update, remove, download }
}
