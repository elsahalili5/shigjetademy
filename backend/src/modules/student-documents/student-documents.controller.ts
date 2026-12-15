import type { Request, Response } from 'express'
import { z } from 'zod'
import { studentDocumentDetailsSchema } from '@shigjetademy/shared/student-documents'
import { HttpError, sendError } from '@lib/httpError.ts'
import { sendStoredFile, toStoredUpload } from '@lib/private-files.ts'
import type { AuthRequest } from '@lib/types.ts'
import { runStudentDocumentUpload, studentDocumentFiles } from './student-document-files.ts'
import { StudentDocumentService } from './student-documents.service.ts'
import type { DocumentReader } from './student-documents.service.ts'

/**
 * Which student a request is about: staff name them in the path, a student is their own login's record, and a guardian's linked child was resolved
 * by actAsLinkedChild before this runs
 */
type StudentSource = 'PATH' | 'OWN' | 'CHILD'

const READER_OF: Record<StudentSource, DocumentReader> = { PATH: 'STAFF', OWN: 'FAMILY', CHILD: 'FAMILY' }

const pathParamsSchema = z.object({ organizationId: z.string(), studentId: z.string().optional(), documentId: z.string().optional() })

/** The organization, student and (for one document) document the request is about */
const resolveScope = async ({ req, source }: { req: AuthRequest; source: StudentSource }) => {
  const userId = req.user?.id
  if (!userId) throw new HttpError(401, 'Unauthorized')
  // The route validated the ids already; parsing again types them
  const params = pathParamsSchema.parse(req.params)
  const studentId = await getStudentId({ req, source, organizationId: params.organizationId, userId, pathStudentId: params.studentId })
  return { organizationId: params.organizationId, studentId, documentId: params.documentId ?? '', userId, reader: READER_OF[source] }
}

type GetStudentIdParams = {
  req: AuthRequest
  source: StudentSource
  organizationId: string
  userId: string
  pathStudentId: string | undefined
}

const getStudentId = async ({ req, source, organizationId, userId, pathStudentId }: GetStudentIdParams) => {
  switch (source) {
    case 'PATH':
    case 'CHILD': {
      const studentId = source === 'CHILD' ? req.childStudentId : pathStudentId
      if (!studentId) throw new HttpError(404, 'Student not found')
      return studentId
    }
    case 'OWN':
      return StudentDocumentService.findOwnStudentId({ organizationId, userId })
    default: {
      const unhandled: never = source
      return unhandled
    }
  }
}

/** The type, note and expiry beside the file, checked like the validation middleware checks a JSON body */
const parseDetails = (body: unknown) => {
  const result = studentDocumentDetailsSchema.safeParse(body)
  if (!result.success) throw new HttpError(400, 'Validation failed', { fieldErrors: z.flattenError(result.error).fieldErrors })
  return result.data
}

const respond =
  (fallback: string, run: (req: AuthRequest, res: Response) => Promise<unknown>) =>
  async (req: Request, res: Response) => {
    try {
      return await run(req, res)
    } catch (error) {
      return sendError({ res, error, fallback })
    }
  }

/** List, upload and download for one way of naming the student */
const createReaderHandlers = (source: StudentSource) => ({
  list: respond('Failed to fetch the documents', async (req, res) => {
    const { reader, ...scope } = await resolveScope({ req, source })
    return res.status(200).json({ data: await StudentDocumentService.list({ organizationId: scope.organizationId, studentId: scope.studentId, reader }) })
  }),

  upload: respond('Failed to upload the document', async (req, res) => {
    const scope = await resolveScope({ req, source })
    // Checked before the file is read, so a student who isn't the organization's never has a file written for them
    await StudentDocumentService.requireStudent(scope)
    await runStudentDocumentUpload(req, res)
    const file = req.file
    try {
      if (!file) throw new HttpError(400, 'Choose a file to upload.')
      const document = await StudentDocumentService.add({
        organizationId: scope.organizationId,
        studentId: scope.studentId,
        reader: scope.reader,
        userId: scope.userId,
        details: parseDetails(req.body),
        file: toStoredUpload(file),
      })
      return res.status(201).json({ data: document })
    } catch (error) {
      if (file) await studentDocumentFiles.removeRefused(file.filename)
      throw error
    }
  }),

  download: respond('Failed to download the document', async (req, res) => {
    const scope = await resolveScope({ req, source })
    const file = await StudentDocumentService.getFile(scope)
    return sendStoredFile({ res, file, fallback: 'Failed to download the document' })
  }),
})

export const StudentDocumentController = {
  staff: {
    ...createReaderHandlers('PATH'),
    update: respond('Failed to save the document', async (req, res) => {
      const scope = await resolveScope({ req, source: 'PATH' })
      return res.status(200).json({ data: await StudentDocumentService.update({ ...scope, details: parseDetails(req.body) }) })
    }),
    remove: respond('Failed to remove the document', async (req, res) => {
      const scope = await resolveScope({ req, source: 'PATH' })
      return res.status(200).json({ data: await StudentDocumentService.remove(scope) })
    }),
  },
  own: createReaderHandlers('OWN'),
  child: createReaderHandlers('CHILD'),
}
