import type { Response } from 'express'
import { prisma } from '@lib/prisma.ts'
import { sendError } from '@lib/httpError.ts'
import type { AuthRequest, TypedRequest } from '@lib/types.ts'
import type { SpaceViewer } from '@modules/groups/space-access.ts'
import type { OrganizationIdParam } from '@modules/organization/organization.types.ts'
import { GradeService } from './grades.service.ts'
import { CertificateService } from './certificate.service.ts'
import { ReportCardService } from './report-card.service.ts'
import type { CertificateParam, GradeGroupParam, GradeGroupQuery, GradeReportQuery, GradeStudentParam } from './grades.types.ts'

type OrganizationRequest = AuthRequest & TypedRequest<unknown, OrganizationIdParam>

type GradebookRequest = AuthRequest & TypedRequest<unknown, OrganizationIdParam, GradeGroupQuery>

type OverviewRequest = AuthRequest & TypedRequest<unknown, OrganizationIdParam, GradeReportQuery>

type GroupReportRequest = AuthRequest & TypedRequest<unknown, GradeGroupParam, GradeReportQuery>

type StudentReportRequest = AuthRequest & TypedRequest<unknown, GradeStudentParam, GradeReportQuery>

type CertificateRequest = AuthRequest & TypedRequest<unknown, CertificateParam>

/** The caller's seat in the organization of the path; the route already checked they may read grades there */
const findViewer = (req: AuthRequest): SpaceViewer | null => {
  const membership = req.user?.memberships.find((item) => item.organization.id === req.params.organizationId)
  if (!req.user || !membership) return null
  return { membershipId: membership.id, userId: req.user.id, role: membership.role }
}

export const GradeController = {
  listGroups: async (req: OrganizationRequest, res: Response) => {
    try {
      const viewer = findViewer(req)
      if (!viewer) return res.status(401).json({ error: 'Unauthorized' })
      const groups = await GradeService.listGroups({ organizationId: req.params.organizationId, viewer })
      return res.status(200).json({ data: groups })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch your groups' })
    }
  },

  getGradebook: async (req: GradebookRequest, res: Response) => {
    try {
      const viewer = findViewer(req)
      if (!viewer) return res.status(401).json({ error: 'Unauthorized' })
      const gradebook = await GradeService.getGradebook({ organizationId: req.params.organizationId, viewer, groupId: req.query.group_id })
      return res.status(200).json({ data: gradebook })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the gradebook' })
    }
  },

  getOverview: async (req: OverviewRequest, res: Response) => {
    try {
      const viewer = findViewer(req)
      if (!viewer) return res.status(401).json({ error: 'Unauthorized' })
      const overview = await GradeService.getOverview({ organizationId: req.params.organizationId, viewer, termId: req.query.term_id })
      return res.status(200).json({ data: overview })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the grades overview' })
    }
  },

  getGroupReport: async (req: GroupReportRequest, res: Response) => {
    try {
      const viewer = findViewer(req)
      if (!viewer) return res.status(401).json({ error: 'Unauthorized' })
      const report = await GradeService.getGroupReport({ organizationId: req.params.organizationId, viewer, groupId: req.params.groupId, termId: req.query.term_id })
      return res.status(200).json({ data: report })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the group’s report' })
    }
  },

  getStudentReport: async (req: StudentReportRequest, res: Response) => {
    try {
      const viewer = findViewer(req)
      if (!viewer) return res.status(401).json({ error: 'Unauthorized' })
      const report = await GradeService.getStudentReport({ organizationId: req.params.organizationId, viewer, studentId: req.params.studentId, termId: req.query.term_id })
      return res.status(200).json({ data: report })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the student’s report' })
    }
  },

  // A student's report card, for staff and lecturers who may report on them
  getReportCard: async (req: StudentReportRequest, res: Response) => {
    try {
      const viewer = findViewer(req)
      if (!viewer) return res.status(401).json({ error: 'Unauthorized' })
      const card = await ReportCardService.getForStaff({ organizationId: req.params.organizationId, viewer, studentId: req.params.studentId, termId: req.query.term_id })
      return res.status(200).json({ data: card })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the report card' })
    }
  },

  // A certificate that the student completed one of their groups' courses
  getCertificate: async (req: CertificateRequest, res: Response) => {
    try {
      const viewer = findViewer(req)
      if (!viewer) return res.status(401).json({ error: 'Unauthorized' })
      const certificate = await CertificateService.getForStaff({ organizationId: req.params.organizationId, viewer, studentId: req.params.studentId, groupId: req.params.groupId })
      return res.status(200).json({ data: certificate })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the certificate' })
    }
  },

  listCertificateStatuses: async (req: StudentReportRequest, res: Response) => {
    try {
      const viewer = findViewer(req)
      if (!viewer) return res.status(401).json({ error: 'Unauthorized' })
      return res.status(200).json({ data: await CertificateService.listStatuses({ organizationId: req.params.organizationId, viewer, studentId: req.params.studentId }) })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the certificates' })
    }
  },

  // Issues the certificate to the student, and the first time tells them and their parents
  issueCertificate: async (req: CertificateRequest, res: Response) => {
    try {
      const viewer = findViewer(req)
      if (!viewer || !req.user) return res.status(401).json({ error: 'Unauthorized' })
      const result = await CertificateService.issue({ organizationId: req.params.organizationId, viewer, studentId: req.params.studentId, groupId: req.params.groupId, actorId: req.user.id })
      return res.status(result.is_first_issue ? 201 : 200).json({ data: result })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to issue the certificate' })
    }
  },

  // The signed-in student's own issued certificates
  listMyCertificates: async (req: OrganizationRequest, res: Response) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Unauthorized' })
      const student = await prisma.student.findFirst({ where: { organization_id: req.params.organizationId, user_id: req.user.id, status: 'ACTIVE' }, select: { id: true } })
      return res.status(200).json({ data: student ? await CertificateService.listIssued({ organizationId: req.params.organizationId, studentId: student.id }) : [] })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch your certificates' })
    }
  },

  // A parent reads their linked child's issued certificates; the child was confirmed linked by the route's gate
  listChildCertificates: async (req: OrganizationRequest, res: Response) => {
    try {
      if (!req.childStudentId) return res.status(401).json({ error: 'Unauthorized' })
      return res.status(200).json({ data: await CertificateService.listIssued({ organizationId: req.params.organizationId, studentId: req.childStudentId }) })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the certificates' })
    }
  },

  // The signed-in student's own report card
  getMyReportCard: async (req: OverviewRequest, res: Response) => {
    try {
      if (!req.user) return res.status(401).json({ error: 'Unauthorized' })
      const card = await ReportCardService.getMine({ organizationId: req.params.organizationId, userId: req.user.id, termId: req.query.term_id })
      return res.status(200).json({ data: card })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch your report card' })
    }
  },

  // A parent's linked child's report card; the route confirmed the link
  getChildReportCard: async (req: OverviewRequest, res: Response) => {
    try {
      if (!req.childStudentId) return res.status(401).json({ error: 'Unauthorized' })
      const card = await ReportCardService.getForChild({ organizationId: req.params.organizationId, studentId: req.childStudentId, termId: req.query.term_id })
      return res.status(200).json({ data: card })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch the report card' })
    }
  },

  listMine: async (req: OrganizationRequest, res: Response) => {
    try {
      const viewer = findViewer(req)
      if (!viewer) return res.status(401).json({ error: 'Unauthorized' })
      const grades = await GradeService.listMine({ organizationId: req.params.organizationId, viewer })
      return res.status(200).json({ data: grades })
    } catch (error) {
      return sendError({ res, error, fallback: 'Failed to fetch your grades' })
    }
  },
}
