// Where student documents are stored and how an upload of one is read
import { STUDENT_DOCUMENT_MAX_BYTES, STUDENT_DOCUMENT_SIZE_MESSAGE, STUDENT_DOCUMENT_TYPE_MESSAGE, isAllowedStudentDocumentFile } from '@shigjetademy/shared/student-documents'
import { createFileUpload } from '@lib/file-upload.ts'
import { createPrivateFileStore } from '@lib/private-files.ts'

/** The type, note and expiry sent beside the file */
const DOCUMENT_FIELD_LIMIT = 5

export const studentDocumentFiles = createPrivateFileStore({ folder: 'student-documents', dirVariable: 'STUDENT_DOCUMENTS_DIR' })

export const runStudentDocumentUpload = createFileUpload({
  fieldName: 'file',
  storage: studentDocumentFiles.storage,
  maxBytes: STUDENT_DOCUMENT_MAX_BYTES,
  maxFields: DOCUMENT_FIELD_LIMIT,
  isAllowed: isAllowedStudentDocumentFile,
  typeMessage: STUDENT_DOCUMENT_TYPE_MESSAGE,
  sizeMessage: STUDENT_DOCUMENT_SIZE_MESSAGE,
})
