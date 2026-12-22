import { apiClient } from '#/api/client'
import type { InviteRecordInput } from '@shigjetademy/shared/invitations'
import type { ImportStudentsInput, ImportStudentsResult } from '@shigjetademy/shared/student-import'
import type { CreateStudentInput, ListStudentsQuery, Student, StudentGroupOption, StudentPage, UpdateStudentInput } from '@shigjetademy/shared/students'

type ListStudentsParams = ListStudentsQuery & {
  organizationId: string
}

type CreateStudentParams = CreateStudentInput & {
  organizationId: string
}

type UpdateStudentParams = UpdateStudentInput & {
  organizationId: string
  studentId: string
}

type StudentActionParams = {
  organizationId: string
  studentId: string
}

type InviteStudentParams = StudentActionParams & InviteRecordInput

const invitationPath = ({ organizationId, studentId }: StudentActionParams) => `/organizations/${organizationId}/students/${studentId}/invitation`

type ImportStudentsParams = ImportStudentsInput & {
  organizationId: string
}

export const studentsApi = {
  importRows: ({ organizationId, ...input }: ImportStudentsParams) => apiClient.post<ImportStudentsResult, ImportStudentsInput>(`/organizations/${organizationId}/students/import`, input),
  list: ({ organizationId, ...params }: ListStudentsParams) => apiClient.get<StudentPage>(`/organizations/${organizationId}/students`, { params }),
  groupOptions: (organizationId: string) => apiClient.get<StudentGroupOption[]>(`/organizations/${organizationId}/students/groups`),
  create: ({ organizationId, ...input }: CreateStudentParams) => apiClient.post<Student, CreateStudentInput>(`/organizations/${organizationId}/students`, input),
  update: ({ organizationId, studentId, ...input }: UpdateStudentParams) =>
    apiClient.put<Student, UpdateStudentInput>(`/organizations/${organizationId}/students/${studentId}`, input),
  archive: ({ organizationId, studentId }: StudentActionParams) => apiClient.post<Student>(`/organizations/${organizationId}/students/${studentId}/archive`),
  restore: ({ organizationId, studentId }: StudentActionParams) => apiClient.post<Student>(`/organizations/${organizationId}/students/${studentId}/restore`),
  // The invitation endpoints answer with the student, its login status updated
  invite: ({ organizationId, studentId, ...input }: InviteStudentParams) => apiClient.post<Student, InviteRecordInput>(invitationPath({ organizationId, studentId }), input),
  resendInvitation: (params: StudentActionParams) => apiClient.post<Student>(`${invitationPath(params)}/resend`),
  revokeInvitation: (params: StudentActionParams) => apiClient.delete<Student>(invitationPath(params)),
}
