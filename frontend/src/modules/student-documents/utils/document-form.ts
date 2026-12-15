import { z } from 'zod'
import { STUDENT_DOCUMENT_MAX_BYTES, STUDENT_DOCUMENT_SIZE_MESSAGE, STUDENT_DOCUMENT_TYPE_MESSAGE, isAllowedStudentDocumentFile, studentDocumentDetailsSchema } from '@shigjetademy/shared/student-documents'
import type { StudentDocument, StudentDocumentDetailsInput } from '@shigjetademy/shared/student-documents'

/** The file checks the server makes too, so a wrong file is refused before it is sent */
const fileSchema = z
  .instanceof(File, { message: 'Choose a file to upload.' })
  .refine((file) => isAllowedStudentDocumentFile({ name: file.name, type: file.type }), STUDENT_DOCUMENT_TYPE_MESSAGE)
  .refine((file) => file.size <= STUDENT_DOCUMENT_MAX_BYTES, STUDENT_DOCUMENT_SIZE_MESSAGE)

/** The upload form: the details and the file */
export const documentUploadFormSchema = studentDocumentDetailsSchema.extend({ file: z.instanceof(File).nullable() }).superRefine((values, context) => {
  const result = fileSchema.safeParse(values.file)
  if (!result.success) context.addIssue({ code: 'custom', path: ['file'], message: result.error.issues[0]?.message ?? 'Choose a file to upload.' })
})

export type DocumentUploadFormValues = z.infer<typeof documentUploadFormSchema>

export const EMPTY_DOCUMENT_UPLOAD: DocumentUploadFormValues = { kind: 'ID', note: '', expires_on: '', file: null }

/** The edit form: the details only; the file stays */
export const documentDetailsFormSchema = studentDocumentDetailsSchema

export const toDocumentDetails = (document: StudentDocument): StudentDocumentDetailsInput => ({ kind: document.kind, note: document.note ?? '', expires_on: document.expires_on ?? '' })

export const toDetailsInput = ({ kind, note, expires_on }: StudentDocumentDetailsInput): StudentDocumentDetailsInput => ({ kind, note, expires_on })
