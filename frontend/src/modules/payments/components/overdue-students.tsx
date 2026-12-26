import { CircleCheck, Lock, UserRound } from 'lucide-react'
import { PAYMENT_GRACE_DAYS } from '@shigjetademy/shared/payments'
import type { OverdueStudent } from '@shigjetademy/shared/payments'
import { EmptyMessage } from '#/components/EmptyMessage'
import { LoadError } from '#/components/LoadError'
import { SkeletonRows } from '#/components/SkeletonRows'
import { useFormatDay } from '#/lib/use-format-date'
import { useOverdueStudents } from '../hooks/use-overdue-students'
import { formatAmounts } from '../utils/format-amounts'
import { useMessages, localized } from '#/lib/i18n'
import { overdueStudentsMessages } from './overdue-students.messages'

interface OverdueStudentsProps {
  organizationId: string
}

/** Students with an overdue invoice: suspended ones first, then those still in their grace period */
export function OverdueStudents({ organizationId }: OverdueStudentsProps) {
  const m = useMessages(overdueStudentsMessages)
  const overdue = useOverdueStudents(organizationId)

  if (overdue.status === 'error') return <LoadError what={m.overdueStudents} onRetry={() => void overdue.refetch()} />
  if (!overdue.data) return <SkeletonRows />
  if (overdue.data.length === 0) return <EmptyMessage icon={CircleCheck} title={m.noOverduePayments} text={m.everyoneIsPaidUp} />
  // A public school's rows are all OVERDUE: nobody's access there is paused, so the rule isn't explained
  const isPublic = overdue.data.every((row) => row.status === 'OVERDUE')
  return (
    <div className="grid gap-3">
      <p className="text-ink-2">
        {isPublic
          ? m.publicNote
          : m.graceNote(PAYMENT_GRACE_DAYS)}
      </p>
      <ul className="rounded-card border border-rule" aria-label={m.overdueStudents2}>
        {overdue.data.map((row) => (
          <OverdueStudentRow key={row.student.id} row={row} />
        ))}
      </ul>
    </div>
  )
}

interface OverdueStudentRowProps {
  row: OverdueStudent
}

const STATUS_BADGES = localized({
  en: { SUSPENDED: 'Suspended', GRACE: 'Grace period', OVERDUE: 'Overdue' } satisfies Record<OverdueStudent['status'], string>,
  sq: { SUSPENDED: 'Pezulluar', GRACE: 'Periudhë faljeje', OVERDUE: 'Me vonesë' },
})

function OverdueStudentRow({ row }: OverdueStudentRowProps) {
  const m = useMessages(overdueStudentsMessages)
  const formatDay = useFormatDay()
  const isSuspended = row.status === 'SUSPENDED'
  return (
    <li className="flex flex-wrap items-center gap-4 border-b border-rule px-5 py-4 last:border-b-0">
      <span className={`grid size-10 flex-none place-items-center rounded-xl ${isSuspended ? 'bg-coral-wash text-coral-deep' : 'bg-kraft-wash text-kraft-ink'}`} aria-hidden="true">
        {isSuspended ? <Lock size={18} strokeWidth={1.9} /> : <UserRound size={18} strokeWidth={1.9} />}
      </span>
      <div className="grid min-w-0 flex-1 gap-1">
        <h3 className="font-semibold break-words">
          {row.student.first_name} {row.student.last_name} <span className="font-data text-[0.85rem] font-normal text-ink-2">{row.student.student_number}</span>
        </h3>
        <p className="flex flex-wrap gap-x-3 text-[0.93rem] text-ink-2">
          {row.overdue_since ? <span>{m.overdueSince(formatDay(row.overdue_since))}</span> : null}
          {row.suspends_on ? <span>{isSuspended ? m.pausedSince(formatDay(row.suspends_on)) : m.pausesOn(formatDay(row.suspends_on))}</span> : null}
        </p>
      </div>
      <div className="grid justify-items-end gap-1 text-right">
        <span className="tabular font-semibold">{formatAmounts(row.overdue)}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-[0.82rem] font-semibold ${isSuspended ? 'bg-coral-wash text-coral-deep' : 'bg-kraft-wash text-kraft-ink'}`}>
          {STATUS_BADGES[row.status]}
        </span>
      </div>
    </li>
  )
}
