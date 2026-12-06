export const financialRecordQueryKeys = {
  /** Every range of an organization's records, so saving an expense refreshes whichever is on screen */
  all: (organizationId: string) => ['organizations', organizationId, 'financial-records'] as const,
  range: ({ organizationId, from, to }: { organizationId: string; from: string; to: string }) => ['organizations', organizationId, 'financial-records', from, to] as const,
}
