// Documents on a student's record. Staff with MANAGE_STUDENTS (checked by the route) read, add, change and remove them for any student of the organization.
// A student reads and adds their own, and a guardian those of a linked child (the route resolves which student). Families never change or remove one.
import { STUDENT_DOCUMENT_EXPIRING_DAYS } from '@shigjetademy/shared/student-documents'
import type { StudentDocument, StudentDocumentDetailsInput, StudentDocumentExpiry } from '@shigjetademy/shared/student-documents'
import type { Prisma } from '@generated/prisma/client.ts'
import { addDays, toDate, toDay } from '@lib/calendar-day.ts'
import { getOrganizationToday } from '@lib/current-period.ts'
import { HttpError } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'
import type { StoredUpload } from '@lib/private-files.ts'
import { studentDocumentFiles } from './student-document-files.ts'

/** Who reads the documents: staff manage them, a family member only reads and adds */
export type DocumentReader = 'STAFF' | 'FAMILY'

type StudentScope = {
  organizationId: string
  studentId: string
}

type DocumentScope = StudentScope & {
  documentId: string
}

const NOT_FOUND = 'Document not found'

const documentSelect = {
  id: true,
  kind: true,
  note: true,
  expires_on: true,
  file_name: true,
  file_type: true,
  file_size: true,
  is_family_upload: true,
  created_at: true,
  uploaded_by: { select: { first_name: true, last_name: true } },
} as const satisfies Prisma.StudentDocumentSelect

type StoredDocument = Prisma.StudentDocumentGetPayload<{ select: typeof documentSelect }>

/** Expired once its day has passed, expiring soon within the window, valid before that */
const getExpiry = ({ expiresOn, today }: { expiresOn: string | null; today: string }): StudentDocumentExpiry => {
  if (!expiresOn) return 'NONE'
  if (expiresOn < today) return 'EXPIRED'
  if (expiresOn <= addDays({ day: today, days: STUDENT_DOCUMENT_EXPIRING_DAYS })) return 'EXPIRES_SOON'
  return 'VALID'
}

const toDocument = ({ document, reader, today }: { document: StoredDocument; reader: DocumentReader; today: string }): StudentDocument => {
  const expiresOn = document.expires_on ? toDay(document.expires_on) : null
  return {
    id: document.id,
    kind: document.kind,
    note: document.note,
    expires_on: expiresOn,
    expiry: getExpiry({ expiresOn, today }),
    file_name: document.file_name,
    file_type: document.file_type,
    file_size: document.file_size,
    uploaded_by: document.uploaded_by,
    is_family_upload: document.is_family_upload,
    created_at: document.created_at.toISOString(),
    can_edit: reader === 'STAFF',
  }
}

const detailColumns = (details: StudentDocumentDetailsInput) => ({
  kind: details.kind,
  note: details.note || null,
  expires_on: details.expires_on ? toDate(details.expires_on) : null,
})

/** The student exists in the organization; 404 otherwise, as for one that doesn't exist */
const requireStudent = async ({ organizationId, studentId }: StudentScope) => {
  if ((await prisma.student.count({ where: { id: studentId, organization_id: organizationId } })) === 0) throw new HttpError(404, 'Student not found')
}

const findDocument = async ({ organizationId, studentId, documentId }: DocumentScope) => {
  const document = await prisma.studentDocument.findFirst({ where: { id: documentId, organization_id: organizationId, student_id: studentId }, select: { id: true, file_key: true, file_name: true, file_type: true } })
  if (!document) throw new HttpError(404, NOT_FOUND)
  return document
}

const loadDocument = async ({ id, reader, organizationId }: { id: string; reader: DocumentReader; organizationId: string }) => {
  const [document, today] = await Promise.all([prisma.studentDocument.findUniqueOrThrow({ where: { id }, select: documentSelect }), getOrganizationToday({ db: prisma, organizationId })])
  return toDocument({ document, reader, today })
}

export const StudentDocumentService = {
  requireStudent,

  /** The student a login reads as: their own active record in the organization; 403 for a login without one */
  findOwnStudentId: async ({ organizationId, userId }: { organizationId: string; userId: string }) => {
    const student = await prisma.student.findFirst({ where: { organization_id: organizationId, user_id: userId, status: 'ACTIVE' }, select: { id: true } })
    if (!student) throw new HttpError(403, 'Only students read their own documents.')
    return student.id
  },

  // Newest first
  list: async ({ reader, ...scope }: StudentScope & { reader: DocumentReader }): Promise<StudentDocument[]> => {
    await requireStudent(scope)
    const [documents, today] = await Promise.all([
      prisma.studentDocument.findMany({
        where: { organization_id: scope.organizationId, student_id: scope.studentId },
        orderBy: [{ created_at: 'desc' }, { id: 'asc' }],
        select: documentSelect,
      }),
      getOrganizationToday({ db: prisma, organizationId: scope.organizationId }),
    ])
    return documents.map((document) => toDocument({ document, reader, today }))
  },

  // The caller takes the stored file away again when this refuses
  add: async ({ reader, userId, details, file, ...scope }: StudentScope & { reader: DocumentReader; userId: string; details: StudentDocumentDetailsInput; file: StoredUpload }): Promise<StudentDocument> => {
    await requireStudent(scope)
    const created = await prisma.studentDocument.create({
      data: {
        organization_id: scope.organizationId,
        student_id: scope.studentId,
        ...detailColumns(details),
        file_key: file.key,
        file_name: file.name,
        file_type: file.type,
        file_size: file.size,
        uploaded_by_id: userId,
        is_family_upload: reader === 'FAMILY',
      },
      select: { id: true },
    })
    return loadDocument({ id: created.id, reader, organizationId: scope.organizationId })
  },

  // Staff only: the type, note and expiry; the file stays
  update: async ({ details, ...scope }: DocumentScope & { details: StudentDocumentDetailsInput }): Promise<StudentDocument> => {
    const document = await findDocument(scope)
    await prisma.studentDocument.update({ where: { id: document.id }, data: detailColumns(details) })
    return loadDocument({ id: document.id, reader: 'STAFF', organizationId: scope.organizationId })
  },

  // Staff only: the row goes, then its file
  remove: async (scope: DocumentScope): Promise<{ id: string }> => {
    const document = await findDocument(scope)
    await prisma.studentDocument.delete({ where: { id: document.id } })
    await studentDocumentFiles.removeOrphans([document.file_key])
    return { id: document.id }
  },

  getFile: async (scope: DocumentScope) => {
    const document = await findDocument(scope)
    return { path: studentDocumentFiles.getPath(document.file_key), name: document.file_name, type: document.file_type }
  },
}
