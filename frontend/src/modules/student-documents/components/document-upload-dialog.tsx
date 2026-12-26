import { useId } from 'react'
import type { ChangeEvent, FormEvent, RefObject } from 'react'
import { STUDENT_DOCUMENT_ACCEPT } from '@shigjetademy/shared/student-documents'
import { FormAlert } from '#/components/FormAlert'
import { FormDialog } from '#/components/FormDialog'
import { FormDialogFooter } from '#/components/FormDialogFooter'
import { FormField } from '#/components/FormField'
import { getErrorMessage, getFieldError } from '#/lib/error-message'
import { fieldProps } from '#/lib/field-props'
import { useDocumentUploadForm } from '../hooks/use-document-forms'
import type { useDocumentChanges } from '../hooks/use-document-changes'
import { EMPTY_DOCUMENT_UPLOAD, toDetailsInput } from '../utils/document-form'
import type { DocumentUploadFormValues } from '../utils/document-form'
import { DocumentDetailFields } from './document-detail-fields'
import { useMessages } from '#/lib/i18n'
import { documentUploadDialogMessages } from './document-upload-dialog.messages'

interface DocumentUploadDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>
  upload: ReturnType<typeof useDocumentChanges>['upload']
  /** Who the document is for, in the dialog's subtitle */
  forWhom: string
}

/** Adds a document: the file, its type, a note and an expiry */
export function DocumentUploadDialog({ dialogRef, upload, forWhom }: DocumentUploadDialogProps) {
  const m = useMessages(documentUploadDialogMessages)
  const fileId = useId()
  const form = useDocumentUploadForm()
  const { errors } = form.formState
  const fieldError = (fieldName: keyof DocumentUploadFormValues) => getFieldError<DocumentUploadFormValues>({ fieldName, formErrors: errors, backendError: upload.error })
  const isPending = upload.isPending

  const handleClose = () => {
    dialogRef.current?.close()
    form.reset(EMPTY_DOCUMENT_UPLOAD)
    upload.reset()
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => form.setValue('file', event.target.files?.[0] ?? null, { shouldValidate: form.formState.isSubmitted })

  const handleValid = (values: DocumentUploadFormValues) => {
    if (!values.file) return
    upload.mutate({ details: toDetailsInput(values), file: values.file }, { onSuccess: handleClose })
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => void form.handleSubmit(handleValid)(event)

  return (
    <FormDialog dialogRef={dialogRef} title={m.uploadDocument} subtitle={m.hint(forWhom)} onClose={handleClose}>
      <form className="flex min-h-0 flex-col" noValidate onSubmit={handleSubmit}>
        <div className="grid gap-5 overflow-y-auto px-6 py-5">
          <FormField id={fileId} label={m.file} error={fieldError('file')}>
            <input
              id={fileId}
              type="file"
              accept={STUDENT_DOCUMENT_ACCEPT}
              className="text-[0.95rem] file:mr-3 file:rounded-lg file:border-0 file:bg-mist file:px-3 file:py-2 file:font-semibold"
              {...fieldProps({ id: fileId, error: fieldError('file'), isPending })}
              onChange={handleFileChange}
            />
          </FormField>
          <DocumentDetailFields
            register={{ kind: form.register('kind'), note: form.register('note'), expires_on: form.register('expires_on') }}
            errors={{ kind: fieldError('kind'), note: fieldError('note'), expires_on: fieldError('expires_on') }}
            isPending={isPending}
          />
          {upload.error ? <FormAlert>{getErrorMessage(upload.error)}</FormAlert> : null}
        </div>
        <FormDialogFooter submitLabel={m.upload} isPending={isPending} onCancel={handleClose} />
      </form>
    </FormDialog>
  )
}
