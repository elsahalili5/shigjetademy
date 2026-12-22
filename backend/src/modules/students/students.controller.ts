import type { Response } from 'express'
import { sendError } from '@lib/httpError.ts'
import type { AuthRequest, TypedRequest } from '@lib/types.ts'
import type { OrganizationIdParam } from '@modules/organization/organization.types.ts'
import { hasOrganizationPermission } from '@shigjetademy/shared/auth'
import type { ImportStudentsInput } from '@shigjetademy/shared/student-import'
import { importStudents } from './student-import.service.ts'
import { StudentService } from './students.service.ts'
import { listStudentsQuerySchema } from './students.schema.ts'
import type { CreateStudentInput, StudentParam, UpdateStudentInput } from './students.types.ts'

type CreateStudentRequest = AuthRequest & TypedRequest<CreateStudentInput, OrganizationIdParam>

type UpdateStudentRequest = AuthRequest & TypedRequest<UpdateStudentInput, StudentParam>

type StudentRequest = AuthRequest & TypedRequest<unknown, StudentParam>

type ImportStudentsRequest = AuthRequest & TypedRequest<ImportStudentsInput, OrganizationIdParam>

export const StudentController = {
  // Checks a spreadsheet's rows (dry run) or imports those that pass; parents and groups need their own permissions, checked per row
  importStudents: async (req: ImportStudentsRequest, res: Response) => {
    try {
      const membership = req.user?.memberships.find((item) => item.organization.id === req.params.organizationId)
      if (!req.user || !membership) return res.status(401).json({ error: 'Unauthorized' })
      const result = await importStudents({
        organizationId: req.params.organizationId,
        actorId: req.user.id,
        rows: req.body.rows,
        isDryRun: req.body.dry_run,
        permissions: {
          canAddParents: hasOrganizationPermission({ membership, permission: 'MANAGE_GUARDIANS' }),
          canEnrol: hasOrganizationPermission({ membership, permission: 'MANAGE_COURSES' }),
        },
      })
      return res.status(req.body.dry_run ? 200 : 201).json({ data: result })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to import the students' })
    }
  },

  listStudents: async (req: TypedRequest<unknown, OrganizationIdParam>, res: Response) => {
    try {
      // The route already answered 400 for a bad query; parsing again types the coerced values
      const page = await StudentService.listStudents({ organizationId: req.params.organizationId, query: listStudentsQuerySchema.parse(req.query) })
      return res.status(200).json({ data: page })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch students' })
    }
  },

  listGroupOptions: async (req: TypedRequest<unknown, OrganizationIdParam>, res: Response) => {
    try {
      const groups = await StudentService.listGroupOptions({ organizationId: req.params.organizationId })
      return res.status(200).json({ data: groups })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch groups' })
    }
  },

  getStudent: async (req: StudentRequest, res: Response) => {
    try {
      const student = await StudentService.getStudent(req.params)
      return res.status(200).json({ data: student })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the student' })
    }
  },

  createStudent: async (req: CreateStudentRequest, res: Response) => {
    try {
      const actorId = req.user?.id
      if (!actorId) {
        return res.status(401).json({ error: 'Unauthorized' })
      }
      const student = await StudentService.createStudent({ organizationId: req.params.organizationId, actorId, data: req.body })
      return res.status(201).json({ data: student })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to add the student' })
    }
  },

  updateStudent: async (req: UpdateStudentRequest, res: Response) => {
    try {
      const actorId = req.user?.id
      if (!actorId) {
        return res.status(401).json({ error: 'Unauthorized' })
      }
      const student = await StudentService.updateStudent({ ...req.params, actorId, data: req.body })
      return res.status(200).json({ data: student })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to save the student' })
    }
  },

  archiveStudent: async (req: StudentRequest, res: Response) => {
    try {
      const actorId = req.user?.id
      if (!actorId) {
        return res.status(401).json({ error: 'Unauthorized' })
      }
      const student = await StudentService.setStudentStatus({ ...req.params, actorId, status: 'ARCHIVED' })
      return res.status(200).json({ data: student })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to archive the student' })
    }
  },

  restoreStudent: async (req: StudentRequest, res: Response) => {
    try {
      const actorId = req.user?.id
      if (!actorId) {
        return res.status(401).json({ error: 'Unauthorized' })
      }
      const student = await StudentService.setStudentStatus({ ...req.params, actorId, status: 'ACTIVE' })
      return res.status(200).json({ data: student })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to restore the student' })
    }
  },
}
