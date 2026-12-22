// Payment events in the organization's activity log, so a paid, failed, voided or refunded invoice leaves a readable trail beside the payment rows themselves
import type { Prisma } from '@generated/prisma/client.ts'

type PaymentActivityAction = 'INVOICE_PAID' | 'PAYMENT_FAILED' | 'INVOICE_VOIDED' | 'PAYMENT_REFUNDED'

type LogPaymentActivityParams = {
  tx: Prisma.TransactionClient
  action: PaymentActivityAction
  invoiceId: string
  /** Who did it: the payer, the staff member who voided or refunded; null for the system or the provider */
  actorId: string | null
}

/** One entry naming the student and the invoice as they read at that moment, like "Arta Gashi · Mathematics · Group A · Course fee" */
export const logPaymentActivity = async ({ tx, action, invoiceId, actorId }: LogPaymentActivityParams) => {
  const invoice = await tx.invoice.findUniqueOrThrow({ where: { id: invoiceId }, select: { organization_id: true, description: true, student: { select: { first_name: true, last_name: true, user_id: true } } } })
  await tx.activityLog.create({
    data: {
      actor_id: actorId,
      action,
      organization_id: invoice.organization_id,
      target_user_id: invoice.student.user_id,
      subject_name: `${invoice.student.first_name} ${invoice.student.last_name} · ${invoice.description}`,
    },
  })
}
