// Sign-ups whose email was never confirmed are removed after 7 days, so made-up addresses don't pile up.
// Only accounts that could never log in are touched: still PENDING, never confirmed, in no organization, and sent no link in the last 7 days,
// so asking for a new link gives someone who forgot another week. Removing one only frees the address: whoever signs up with it next
// must still confirm it from that inbox.
import type { Prisma } from '@generated/prisma/client.ts'
import { prisma } from '@lib/prisma.ts'

const DAY_MS = 24 * 60 * 60 * 1000
export const UNCONFIRMED_ACCOUNT_DAYS = 7

/** The accounts the cleanup may delete at that moment */
export const staleUnconfirmedAccounts = (now: Date) => {
  const cutoff = new Date(now.getTime() - UNCONFIRMED_ACCOUNT_DAYS * DAY_MS)
  return {
    status: 'PENDING',
    email_confirmed: false,
    created_at: { lt: cutoff },
    memberships: { none: {} },
    user_tokens: { none: { type: 'EMAIL_VERIFICATION', created_at: { gte: cutoff } } },
  } satisfies Prisma.UserWhereInput
}

/** Deletes them; their links go with them. Returns how many. */
export const deleteStaleUnconfirmedAccounts = async ({ now }: { now: Date }) => {
  const { count } = await prisma.user.deleteMany({ where: staleUnconfirmedAccounts(now) })
  return count
}
