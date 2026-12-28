import { apiClient } from '#/api/client'
import type {
  ClientOrganization,
  ClientOrganizationDetail,
  CreateOrganizationInput,
  MessageOwnerInput,
  MessageOwnerResult,
  SentOwnerMessage,
  OrganizationOverview,
  OrganizationProfile,
  OrganizationSector,
  OrganizationStatus,
  PlatformStats,
  UpdateOrganizationProfileInput,
  UpdateOrganizationSectorInput,
  UpdateOrganizationStatusInput,
} from '@shigjetademy/shared/organization'

type UpdateStatusParams = {
  organizationId: string
  status: UpdateOrganizationStatusInput['status']
}

type UpdateSectorParams = UpdateOrganizationSectorInput & {
  organizationId: string
}

type UpdateProfileParams = UpdateOrganizationProfileInput & {
  organizationId: string
}

type CreatedOrganization = {
  id: string
  name: string
}

type MessageOwnerParams = MessageOwnerInput & { organizationId: string }

export const organizationApi = {
  create: (payload: CreateOrganizationInput) => apiClient.post<CreatedOrganization, CreateOrganizationInput>('/organizations', payload),
  list: () => apiClient.get<ClientOrganization[]>('/organizations'),
  stats: () => apiClient.get<PlatformStats>('/organizations/stats'),
  get: (organizationId: string) => apiClient.get<ClientOrganizationDetail>(`/organizations/${organizationId}`),
  profile: (organizationId: string) => apiClient.get<OrganizationProfile>(`/organizations/${organizationId}/profile`),
  updateProfile: ({ organizationId, ...input }: UpdateProfileParams) =>
    apiClient.put<OrganizationProfile, UpdateOrganizationProfileInput>(`/organizations/${organizationId}/profile`, input),
  overview: (organizationId: string) => apiClient.get<OrganizationOverview>(`/organizations/${organizationId}/overview`),
  updateStatus: ({ organizationId, status }: UpdateStatusParams) =>
    apiClient.patch<{ id: string; status: OrganizationStatus }, UpdateOrganizationStatusInput>(`/organizations/${organizationId}/status`, { status }),
  updateSector: ({ organizationId, sector }: UpdateSectorParams) =>
    apiClient.patch<{ id: string; sector: OrganizationSector }, UpdateOrganizationSectorInput>(`/organizations/${organizationId}/sector`, { sector }),
  ownerMessages: () => apiClient.get<SentOwnerMessage[]>('/organizations/owner-messages'),
  messageOwner: ({ organizationId, ...input }: MessageOwnerParams) => apiClient.post<MessageOwnerResult, MessageOwnerInput>(`/organizations/${organizationId}/owner-message`, input),
}
