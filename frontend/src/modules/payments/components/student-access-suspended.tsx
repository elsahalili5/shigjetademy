import { Lock } from 'lucide-react'
import { PAYMENT_GRACE_DAYS } from '@shigjetademy/shared/payments'
import type { StudentAccess } from '@shigjetademy/shared/payments'
import { Link } from '@tanstack/react-router'
import { formatAmounts } from '../utils/format-amounts'
import { useMessages } from '#/lib/i18n'
import { studentAccessSuspendedMessages } from './student-access-suspended.messages'

interface StudentAccessSuspendedProps {
  access: StudentAccess
  organizationName: string
}

/** Shown to a student in place of their learning pages while their access is suspended for an overdue payment */
export function StudentAccessSuspended({ access, organizationName }: StudentAccessSuspendedProps) {
  const m = useMessages(studentAccessSuspendedMessages)
  return (
    <div className="grid h-full place-items-center bg-linear-to-b from-coral-wash to-white to-40% p-8 text-center">
      <div className="grid max-w-[46ch] justify-items-center gap-4" role="alert">
        <span className="grid size-16 place-items-center rounded-[18px] bg-white text-coral-deep shadow-card" aria-hidden="true">
          <Lock size={28} strokeWidth={1.6} />
        </span>
        <h1 className="font-display text-[1.9rem] leading-tight font-[680] tracking-[-0.03em]">{m.yourAccessIsPaused}</h1>
        <p className="text-ink-2">
          {m.body({ organization: organizationName, days: PAYMENT_GRACE_DAYS })}
        </p>
        <p className="text-[1.15rem]">
          {m.outstanding} <strong className="font-semibold">{formatAmounts(access.outstanding)}</strong>
        </p>
        <Link className="button button--primary" to="/dashboard/my-payments">
          {m.payNow}
        </Link>
        <p className="text-[0.93rem] text-ink-2">{m.accessComesBackOn}</p>
      </div>
    </div>
  )
}
