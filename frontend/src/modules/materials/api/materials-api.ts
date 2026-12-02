import { apiClient } from '#/api/client'
import { downloadFile, uploadForm } from '#/api/files'
import type { CreateMaterialInput, Material, MaterialFileFieldsInput, MaterialSpace, MaterialSpaceInput, UpdateMaterialInput } from '@shigjetademy/shared/materials'

type CreateParams = CreateMaterialInput & {
  organizationId: string
}

type UploadParams = {
  organizationId: string
  fields: MaterialFileFieldsInput
  file: File
}

type ListParams = MaterialSpaceInput & {
  organizationId: string
  /** A guardian reading as their linked child */
  studentId?: string | null
}

type MaterialParams = {
  organizationId: string
  materialId: string
  studentId?: string | null
}

type UpdateParams = UpdateMaterialInput & MaterialParams

const materialsPath = (organizationId: string, studentId?: string | null) => (studentId ? `/organizations/${organizationId}/me/children/${studentId}/materials` : `/organizations/${organizationId}/materials`)

const materialPath = ({ organizationId, materialId, studentId }: MaterialParams) => `${materialsPath(organizationId, studentId)}/${materialId}`

export const materialsApi = {
  listSpaces: ({ organizationId, studentId }: { organizationId: string; studentId: string | null }) => apiClient.get<MaterialSpace[]>(`${materialsPath(organizationId, studentId)}/spaces`),
  list: ({ organizationId, studentId, ...space }: ListParams) => apiClient.get<Material[]>(materialsPath(organizationId, studentId), { params: space }),
  create: ({ organizationId, ...input }: CreateParams) => apiClient.post<Material, CreateMaterialInput>(materialsPath(organizationId), input),
  upload: ({ organizationId, fields, file }: UploadParams) => uploadForm<Material>({ url: `${materialsPath(organizationId)}/files`, fields, file }),
  download: (params: MaterialParams) => downloadFile(`${materialPath(params)}/download`),
  update: ({ organizationId, materialId, ...input }: UpdateParams) => apiClient.put<Material, UpdateMaterialInput>(materialPath({ organizationId, materialId }), input),
  remove: (params: MaterialParams) => apiClient.delete<{ id: string }>(materialPath(params)),
}
