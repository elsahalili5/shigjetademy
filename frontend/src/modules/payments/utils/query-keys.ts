type InvoiceKeyParams = {
  organizationId: string
  studentId: string | null
}

export const paymentQueryKeys = {
  mine: ({ organizationId, studentId }: InvoiceKeyParams) => ['organizations', organizationId, ...(studentId ? ['children', studentId] : []), 'invoices', 'mine'] as const,
}
