import { useRef } from 'react'
import { FileText, Upload } from 'lucide-react'
import { EmptyMessage } from '#/components/EmptyMessage'
import { FormAlert } from '#/components/FormAlert'
import { LoadError } from '#/components/LoadError'
import { SectionCard } from '#/components/SectionCard'
import { SkeletonRows } from '#/components/SkeletonRows'
import { getErrorMessage } from '#/lib/error-message'
import { useDocumentChanges } from '../hooks/use-document-changes'
import { useStudentDocuments } from '../hooks/use-student-documents'
import type { DocumentScope } from '../utils/document-scope'
import { DocumentItem } from './document-item'
import { DocumentUploadDialog } from './document-upload-dialog'
import { useMessages } from '#/lib/i18n'
import { studentDocumentsSectionMessages } from './student-documents-section.messages'

interface StudentDocumentsSectionProps {
  organizationId: string
  scope: DocumentScope
  /** Who the documents belong to, like "Alba Krasniqi" or "you" */
  forWhom: string
}

/** A student's documents with an upload button; staff also change and remove them, families only add and download */
export function StudentDocumentsSection({ organizationId, scope, forWhom }: StudentDocumentsSectionProps) {
  const m = useMessages(studentDocumentsSectionMessages)
  const documents = useStudentDocuments({ organizationId, scope })
  const changes = useDocumentChanges({ organizationId, scope })
  const uploadRef = useRef<HTMLDialogElement>(null)

  return (
    <SectionCard
      title={m.documents}
      action={
        <button type="button" className="button button--ghost min-h-9 gap-1.5 px-3.5 text-[0.95rem]" onClick={() => uploadRef.current?.showModal()}>
          <Upload size={16} aria-hidden="true" />
          {m.uploadDocument}
        </button>
      }
    >
      <DocumentsContent documents={documents} changes={changes} />
      {changes.remove.isError ? (
        <div className="px-5 pb-4">
          <FormAlert>{getErrorMessage(changes.remove.error)}</FormAlert>
        </div>
      ) : null}
      <DocumentUploadDialog dialogRef={uploadRef} upload={changes.upload} forWhom={forWhom} />
    </SectionCard>
  )
}

interface DocumentsContentProps {
  documents: ReturnType<typeof useStudentDocuments>
  changes: ReturnType<typeof useDocumentChanges>
}

function DocumentsContent({ documents, changes }: DocumentsContentProps) {
  const m = useMessages(studentDocumentsSectionMessages)
  if (documents.status === 'error') return <LoadError what="documents" onRetry={() => void documents.refetch()} />
  if (!documents.data) return <SkeletonRows />
  if (documents.data.length === 0) return <EmptyMessage icon={FileText} title={m.noDocumentsYet} text={m.idsCertificatesAndEnrolment} />
  return (
    <ul aria-label={m.documents}>
      {documents.data.map((document) => (
        <DocumentItem key={document.id} document={document} changes={changes} />
      ))}
    </ul>
  )
}
