import { apiClient } from '#/api/client'
import type { GradeOverview, GroupReport, IssueCertificateResult, IssuedCertificate, ReportCard, StaffCertificate, StudentCertificateStatus, StudentReport } from '@shigjetademy/shared/grades'

type OverviewParams = {
  organizationId: string
  /** Without one, the server picks the term that holds today */
  termId: string | null
}

type GroupReportParams = OverviewParams & {
  groupId: string
}

type StudentReportParams = OverviewParams & {
  studentId: string
}

const gradesPath = (organizationId: string) => `/organizations/${organizationId}/grades`

/** Whose report card: a student staff report on, the signed-in student's own, or a parent's linked child's */
export type ReportCardSource = { kind: 'STAFF'; studentId: string } | { kind: 'MINE' } | { kind: 'CHILD'; studentId: string }

const reportCardPath = ({ organizationId, source }: { organizationId: string; source: ReportCardSource }) => {
  switch (source.kind) {
    case 'STAFF':
      return `${gradesPath(organizationId)}/students/${source.studentId}/report-card`
    case 'MINE':
      return `/organizations/${organizationId}/me/report-card`
    case 'CHILD':
      return `/organizations/${organizationId}/me/children/${source.studentId}/report-card`
    default: {
      const unknown: never = source
      throw new Error(`Unknown report card source: ${String(unknown)}`)
    }
  }
}

type CertificateParams = {
  organizationId: string
  studentId: string
  groupId: string
}

type ReportCardParams = OverviewParams & {
  source: ReportCardSource
}

export const performanceApi = {
  getOverview: ({ organizationId, termId }: OverviewParams) => apiClient.get<GradeOverview>(`${gradesPath(organizationId)}/overview`, { params: { term_id: termId ?? undefined } }),
  getGroupReport: ({ organizationId, groupId, termId }: GroupReportParams) =>
    apiClient.get<GroupReport>(`${gradesPath(organizationId)}/overview/groups/${groupId}`, { params: { term_id: termId ?? undefined } }),
  getStudentReport: ({ organizationId, studentId, termId }: StudentReportParams) =>
    apiClient.get<StudentReport>(`${gradesPath(organizationId)}/students/${studentId}/report`, { params: { term_id: termId ?? undefined } }),
  getCertificate: ({ organizationId, studentId, groupId }: CertificateParams) => apiClient.get<StaffCertificate>(`${gradesPath(organizationId)}/students/${studentId}/certificates/${groupId}`),
  listCertificateStatuses: ({ organizationId, studentId }: { organizationId: string; studentId: string }) =>
    apiClient.get<StudentCertificateStatus[]>(`${gradesPath(organizationId)}/students/${studentId}/certificates`),
  issueCertificate: ({ organizationId, studentId, groupId }: CertificateParams) => apiClient.post<IssueCertificateResult>(`${gradesPath(organizationId)}/students/${studentId}/certificates/${groupId}/issue`),
  /** The signed-in student's issued certificates, or a parent's linked child's */
  listIssuedCertificates: ({ organizationId, studentId }: { organizationId: string; studentId: string | null }) =>
    apiClient.get<IssuedCertificate[]>(`/organizations/${organizationId}/me${studentId ? `/children/${studentId}` : ''}/certificates`),
  getReportCard: ({ organizationId, source, termId }: ReportCardParams) => apiClient.get<ReportCard>(reportCardPath({ organizationId, source }), { params: { term_id: termId ?? undefined } }),
}
