import { apiClient } from '#/api/client'
import { downloadFile, uploadForm } from '#/api/files'
import type { StudentDocument, StudentDocumentDetailsInput } from '@shigjetademy/shared/student-documents'
import { getDocumentsPath } from '../utils/document-scope'
import type { DocumentScope } from '../utils/document-scope'

type ScopeParams = {
  organizationId: string
  scope: DocumentScope
}

type DocumentParams = ScopeParams & {
  documentId: string
}

export const studentDocumentsApi = {
  list: (params: ScopeParams) => apiClient.get<StudentDocument[]>(getDocumentsPath(params)),
  upload: ({ details, file, ...params }: ScopeParams & { details: StudentDocumentDetailsInput; file: File }) =>
    uploadForm<StudentDocument>({ url: getDocumentsPath(params), fields: details, file }),
  update: ({ details, documentId, ...params }: DocumentParams & { details: StudentDocumentDetailsInput }) =>
    apiClient.put<StudentDocument, StudentDocumentDetailsInput>(`${getDocumentsPath(params)}/${documentId}`, details),
  remove: ({ documentId, ...params }: DocumentParams) => apiClient.delete<{ id: string }>(`${getDocumentsPath(params)}/${documentId}`),
  download: ({ documentId, ...params }: DocumentParams) => downloadFile(`${getDocumentsPath(params)}/${documentId}/download`),
}
