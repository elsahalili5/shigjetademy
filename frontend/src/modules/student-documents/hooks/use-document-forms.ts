import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { StudentDocumentDetailsInput } from '@shigjetademy/shared/student-documents'
import { EMPTY_DOCUMENT_UPLOAD, documentDetailsFormSchema, documentUploadFormSchema } from '../utils/document-form'
import type { DocumentUploadFormValues } from '../utils/document-form'

export function useDocumentUploadForm() {
  return useForm<DocumentUploadFormValues>({ resolver: zodResolver(documentUploadFormSchema), defaultValues: EMPTY_DOCUMENT_UPLOAD })
}

export function useDocumentDetailsForm(defaultValues: StudentDocumentDetailsInput) {
  return useForm<StudentDocumentDetailsInput>({ resolver: zodResolver(documentDetailsFormSchema), defaultValues })
}
