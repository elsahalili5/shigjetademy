import type { FormEvent, RefObject } from 'react'
import type { StudentDocument, StudentDocumentDetailsInput } from '@shigjetademy/shared/student-documents'
import { FormAlert } from '#/components/FormAlert'
import { FormDialog } from '#/components/FormDialog'
import { FormDialogFooter } from '#/components/FormDialogFooter'
import { getErrorMessage, getFieldError } from '#/lib/error-message'
import { useDocumentDetailsForm } from '../hooks/use-document-forms'
import type { useDocumentChanges } from '../hooks/use-document-changes'
import { toDocumentDetails } from '../utils/document-form'
import { DocumentDetailFields } from './document-detail-fields'
import { useMessages } from '#/lib/i18n'
import { documentEditDialogMessages } from './document-edit-dialog.messages'

interface DocumentEditDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>
  document: StudentDocument
  update: ReturnType<typeof useDocumentChanges>['update']
}

/** Changes a document's type, note and expiry; the file stays */
export function DocumentEditDialog({ dialogRef, document, update }: DocumentEditDialogProps) {
  const m = useMessages(documentEditDialogMessages)
  const form = useDocumentDetailsForm(toDocumentDetails(document))
  const { errors } = form.formState
  const fieldError = (fieldName: keyof StudentDocumentDetailsInput) => getFieldError<StudentDocumentDetailsInput>({ fieldName, formErrors: errors, backendError: update.error })

  const handleClose = () => {
    dialogRef.current?.close()
    form.reset()
    update.reset()
  }

  const handleValid = (details: StudentDocumentDetailsInput) => update.mutate({ documentId: document.id, details }, { onSuccess: () => dialogRef.current?.close() })

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => void form.handleSubmit(handleValid)(event)

  return (
    <FormDialog dialogRef={dialogRef} title={m.editDocument} subtitle={document.file_name} onClose={handleClose}>
      <form className="flex min-h-0 flex-col" noValidate onSubmit={handleSubmit}>
        <div className="grid gap-5 overflow-y-auto px-6 py-5">
          <DocumentDetailFields
            register={{ kind: form.register('kind'), note: form.register('note'), expires_on: form.register('expires_on') }}
            errors={{ kind: fieldError('kind'), note: fieldError('note'), expires_on: fieldError('expires_on') }}
            isPending={update.isPending}
          />
          {update.error ? <FormAlert>{getErrorMessage(update.error)}</FormAlert> : null}
        </div>
        <FormDialogFooter submitLabel={m.saveChanges} isPending={update.isPending} onCancel={handleClose} />
      </form>
    </FormDialog>
  )
}
