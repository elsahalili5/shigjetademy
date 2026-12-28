type InvoiceKeyParams = {
  organizationId: string
  studentId: string | null
}

export const paymentQueryKeys = {
  mine: ({ organizationId, studentId }: InvoiceKeyParams) => ['organizations', organizationId, ...(studentId ? ['children', studentId] : []), 'invoices', 'mine'] as const,
  /** The student's credit from a move to another course */
  credit: ({ organizationId, studentId }: InvoiceKeyParams) => ['organizations', organizationId, ...(studentId ? ['children', studentId] : []), 'credit'] as const,
  /** Whether the student's access is suspended for an overdue payment */
  access: ({ organizationId, studentId }: InvoiceKeyParams) => ['organizations', organizationId, ...(studentId ? ['children', studentId] : []), 'access'] as const,
  /** Everything the institution's staff read about money; one prefix so a refund refreshes all of it */
  staff: (organizationId: string) => ['organizations', organizationId, 'payments'] as const,
  invoices: ({ organizationId, status }: { organizationId: string; status: string }) => ['organizations', organizationId, 'payments', 'invoices', status] as const,
  credits: (organizationId: string) => ['organizations', organizationId, 'payments', 'credits'] as const,
  overdueStudents: (organizationId: string) => ['organizations', organizationId, 'payments', 'overdue-students'] as const,
  summary: (organizationId: string) => ['organizations', organizationId, 'payments', 'summary'] as const,
  transactions: (organizationId: string | null) => (organizationId ? (['organizations', organizationId, 'payments', 'transactions'] as const) : (['platform', 'payments', 'transactions'] as const)),
  platformSummary: ['platform', 'payments', 'summary'] as const,
}
