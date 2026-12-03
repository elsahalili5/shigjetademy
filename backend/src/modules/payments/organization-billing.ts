// How an organization pays Shigjetademy. Public schools can run on a subscription alone and never take student payments; private schools and academies pay a
// commission on what they collect, with or without a subscription. This is separate from the payment terms of each course.
import type { BillingModel, Prisma } from '@generated/prisma/client.ts'
import { HttpError } from '@lib/httpError.ts'
import { prisma } from '@lib/prisma.ts'

/** An organization with no billing row pays by commission */
export const DEFAULT_BILLING_MODEL = 'COMMISSION' as const satisfies BillingModel

type OrganizationParam = {
  db?: Pick<Prisma.TransactionClient, 'organizationBilling'>
  organizationId: string
}

export const getBillingModel = async ({ db = prisma, organizationId }: OrganizationParam): Promise<BillingModel> => {
  const billing = await db.organizationBilling.findUnique({ where: { organization_id: organizationId }, select: { billing_model: true } })
  return billing?.billing_model ?? DEFAULT_BILLING_MODEL
}

/** Only models with a commission take student payments; a subscription-only organization keeps every course free */
export const allowsStudentPayments = (model: BillingModel) => model !== 'SUBSCRIPTION'

export const requireStudentPayments = async (params: OrganizationParam) => {
  if (!allowsStudentPayments(await getBillingModel(params))) {
    throw new HttpError(403, 'This organization doesn’t take student payments.')
  }
}
