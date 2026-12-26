import { CircleAlert, Lock } from 'lucide-react'
import { PAYMENT_GRACE_DAYS } from '@shigjetademy/shared/payments'
import type { StudentAccess } from '@shigjetademy/shared/payments'
import { useFormatDay } from '#/lib/use-format-date'
import { useStudentAccess } from '../hooks/use-student-access'
import { formatAmounts } from '../utils/format-amounts'
import { useMessages } from '#/lib/i18n'
import { paymentAccessNoticeMessages } from './payment-access-notice.messages'

interface PaymentAccessNoticeProps {
  organizationId: string
  /** A payment was started and is not confirmed yet, so the status is looked at again until it is */
  isConfirming: boolean
}

/** Above a student's (or a linked child's) invoices: how long access lasts with an overdue invoice, or that it is suspended and how to bring it back */
export function PaymentAccessNotice({ organizationId, isConfirming }: PaymentAccessNoticeProps) {
  const access = useStudentAccess({ organizationId, isConfirming })
  if (!access.data) return null
  switch (access.data.status) {
    case 'ACTIVE':
      return null
    case 'GRACE':
      return <GraceNotice access={access.data} />
    case 'SUSPENDED':
      return <SuspendedNotice access={access.data} />
    case 'OVERDUE':
      return <OverdueNotice access={access.data} />
    default: {
      const unhandled: never = access.data.status
      throw new Error(`Unknown access status: ${String(unhandled)}`)
    }
  }
}

interface AccessNoticeProps {
  access: StudentAccess
}

function GraceNotice({ access }: AccessNoticeProps) {
  const m = useMessages(paymentAccessNoticeMessages)
  const formatDay = useFormatDay()
  return (
    <div role="status" className="flex items-start gap-3 rounded-xl bg-kraft-wash px-4 py-3 text-kraft-ink">
      <CircleAlert size={19} strokeWidth={1.9} className="mt-0.5 flex-none" aria-hidden="true" />
      <p>
        <strong className="font-semibold">{m.overdue(formatAmounts(access.overdue))}</strong>
        {access.overdue_since ? m.since(formatDay(access.overdue_since)) : ''}{m.graceStays(PAYMENT_GRACE_DAYS)}
        {access.suspends_on ? m.pausesOn(formatDay(access.suspends_on)) : null}.
      </p>
    </div>
  )
}

function SuspendedNotice({ access }: AccessNoticeProps) {
  const m = useMessages(paymentAccessNoticeMessages)
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl bg-coral-wash px-4 py-3 text-coral-deep">
      <Lock size={19} strokeWidth={1.9} className="mt-0.5 flex-none" aria-hidden="true" />
      <p>
        <strong className="font-semibold">{m.paused}</strong>{m.pausedBecause(PAYMENT_GRACE_DAYS)}
        <strong className="font-semibold">{formatAmounts(access.outstanding)}</strong>{m.payBelow}
      </p>
    </div>
  )
}

/** A public school's overdue invoice: what is owed, and nothing about access, which is never paused there */
function OverdueNotice({ access }: AccessNoticeProps) {
  const m = useMessages(paymentAccessNoticeMessages)
  const formatDay = useFormatDay()
  return (
    <div role="status" className="flex items-start gap-3 rounded-xl bg-kraft-wash px-4 py-3 text-kraft-ink">
      <CircleAlert size={19} strokeWidth={1.9} className="mt-0.5 flex-none" aria-hidden="true" />
      <p>
        <strong className="font-semibold">{m.overdue(formatAmounts(access.overdue))}</strong>
        {access.overdue_since ? m.since(formatDay(access.overdue_since)) : ''}{m.pleasePay}
      </p>
    </div>
  )
}
