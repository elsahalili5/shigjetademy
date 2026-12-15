// Documents kept on a student's record, like an ID, certificates or enrolment papers. Staff with Students manage them; the student and their linked
// guardians read them and may add their own. The forms and the endpoints share these rules.
import { z } from 'zod'

export const STUDENT_DOCUMENT_KINDS = ['ID', 'CERTIFICATE', 'ENROLMENT_FORM', 'MEDICAL', 'OTHER'] as const

export type StudentDocumentKind = (typeof STUDENT_DOCUMENT_KINDS)[number]

export const STUDENT_DOCUMENT_KIND_LABELS = {
  ID: 'ID',
  CERTIFICATE: 'Certificate',
  ENROLMENT_FORM: 'Enrolment form',
  MEDICAL: 'Medical',
  OTHER: 'Other',
} as const satisfies Record<StudentDocumentKind, string>

export const STUDENT_DOCUMENT_NOTE_MAX_LENGTH = 300

/** An expiry this many days away or less reads as expiring soon */
export const STUDENT_DOCUMENT_EXPIRING_DAYS = 30

export const STUDENT_DOCUMENT_MAX_BYTES = 10 * 1024 * 1024

/** The file types documents take, each with the extensions a file of it may have: PDF, images and Word */
export const STUDENT_DOCUMENT_FILE_TYPES = {
  'application/pdf': ['pdf'],
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
  'application/msword': ['doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
} as const satisfies Record<string, readonly string[]>

type StudentDocumentFileType = keyof typeof STUDENT_DOCUMENT_FILE_TYPES

const isStudentDocumentFileType = (type: string): type is StudentDocumentFileType => Object.hasOwn(STUDENT_DOCUMENT_FILE_TYPES, type)

/** The file picker's filter: every allowed extension */
export const STUDENT_DOCUMENT_ACCEPT = Object.values(STUDENT_DOCUMENT_FILE_TYPES)
  .flat()
  .map((extension) => `.${extension}`)
  .join(',')

export const STUDENT_DOCUMENT_TYPE_MESSAGE = 'Upload a PDF, an image (JPG, PNG or WebP) or a Word file.'

export const STUDENT_DOCUMENT_SIZE_MESSAGE = 'Files must be 10 MB or smaller.'

/** An allowed type whose name ends in one of that type's extensions */
export const isAllowedStudentDocumentFile = ({ name, type }: { name: string; type: string }) => {
  if (!isStudentDocumentFileType(type)) return false
  const extension = name.split('.').pop()?.toLowerCase() ?? ''
  const extensions: readonly string[] = STUDENT_DOCUMENT_FILE_TYPES[type]
  return name.includes('.') && extensions.includes(extension)
}

/** What a document says about itself; an empty note or expiry is none. Expiry is a calendar day like 2027-06-30. */
export const studentDocumentDetailsSchema = z.object({
  kind: z.enum(STUDENT_DOCUMENT_KINDS, 'Choose the type of document.'),
  note: z.string().trim().max(STUDENT_DOCUMENT_NOTE_MAX_LENGTH, `Keep the note under ${STUDENT_DOCUMENT_NOTE_MAX_LENGTH} characters.`),
  expires_on: z.union([z.iso.date({ error: 'Choose a valid date.' }), z.literal('')]),
})

export type StudentDocumentDetailsInput = z.infer<typeof studentDocumentDetailsSchema>

export type StudentDocumentExpiry = 'NONE' | 'VALID' | 'EXPIRES_SOON' | 'EXPIRED'

/** One document on a student's record. Dates are calendar days; created_at is an ISO timestamp in UTC. */
export type StudentDocument = {
  id: string
  kind: StudentDocumentKind
  note: string | null
  expires_on: string | null
  expiry: StudentDocumentExpiry
  file_name: string
  file_type: string
  file_size: number
  /** Who added it; null once that login is deleted */
  uploaded_by: { first_name: string; last_name: string } | null
  /** Added by the student or a guardian rather than staff */
  is_family_upload: boolean
  created_at: string
  /** Staff with Students change and remove documents; families only add and read */
  can_edit: boolean
}
