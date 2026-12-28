import { useId, useState } from 'react'
import { useWatch } from 'react-hook-form'
import type { RefObject } from 'react'
import type { Group, GroupEnrolment, MoveStudentResult } from '@shigjetademy/shared/groups'
import { fromMinorUnits, isPaymentCurrency, toMinorUnits } from '@shigjetademy/shared/money'
import type { MovableCredit } from '@shigjetademy/shared/payments'
import { getStudentName } from '@shigjetademy/shared/students'
import { FormAlert } from '#/components/FormAlert'
import { FormDialog } from '#/components/FormDialog'
import { LoadError } from '#/components/LoadError'
import { SelectField } from '#/components/SelectField'
import { getErrorMessage, getFieldError } from '#/lib/error-message'
import { formatMoney } from '#/lib/payment-terms'
import { FieldError, INPUT_CLASS } from '#/modules/auth/components/auth-field'
import { useGroupMoveForm } from '../hooks/use-group-move-form'
import { useGroups } from '../hooks/use-groups'
import { useMovableCredit } from '../hooks/use-movable-credit'
import { useMoveStudent } from '../hooks/use-move-student'
import { getEnrolmentCountLabel, isGroupFull } from '../utils/enrolment-count'
import { useMessages } from '#/lib/i18n'
import { groupMoveDialogMessages } from './group-move-dialog.messages'

export type GroupMoveDialogMode = {
  /** Null until a student's Move action opens the dialog */
  enrolment: GroupEnrolment | null
  openCount: number
}

/** "Group B · Physics · 2026–27 · 3/20" */
const getTargetLabel = (group: Group) => [group.name, group.course.name, group.academic_year.name, getEnrolmentCountLabel(group)].join(' · ')

interface GroupMoveDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>
  organizationId: string
  group: Group
  mode: GroupMoveDialogMode
  onMoved: (message: string) => void
}

/** Moves a student to another active group, of any course, in one step */
export function GroupMoveDialog({ dialogRef, organizationId, group, mode, onMoved }: GroupMoveDialogProps) {
  const m = useMessages(groupMoveDialogMessages)
  const { enrolment } = mode
  const handleClose = () => dialogRef.current?.close()

  const handleMoved = (message: string) => {
    handleClose()
    onMoved(message)
  }

  return (
    <FormDialog dialogRef={dialogRef} title={enrolment ? m.moveName({ name: getStudentName(enrolment.student) }) : m.moveAStudent} subtitle={m.theyLeaveThisGroup} onClose={handleClose}>
      {/* A new key per opening remounts the form, so an old choice and error don't come back */}
      {enrolment ? <GroupMoveForm key={mode.openCount} organizationId={organizationId} group={group} enrolment={enrolment} onMoved={handleMoved} onCancel={handleClose} /> : null}
    </FormDialog>
  )
}

interface GroupMoveFormProps {
  organizationId: string
  group: Group
  enrolment: GroupEnrolment
  onMoved: (message: string) => void
  onCancel: () => void
}

function GroupMoveForm({ organizationId, group, enrolment, onMoved, onCancel }: GroupMoveFormProps) {
  const m = useMessages(groupMoveDialogMessages)
  const groups = useGroups({ organizationId, status: 'ACTIVE', courseId: '', yearId: '' })
  const moveStudent = useMoveStudent({ organizationId, groupId: group.id, enrolmentId: enrolment.id })
  const movableCredit = useMovableCredit({ organizationId, groupId: group.id, enrolmentId: enrolment.id })
  const form = useGroupMoveForm()
  const targetId = useId()
  const creditId = useId()
  const chosenId = useWatch({ control: form.control, name: 'group_id' })
  const [creditText, setCreditText] = useState<string | null>(null)
  const [creditError, setCreditError] = useState<string | null>(null)
  const targets = (groups.data?.groups ?? []).filter((target) => target.id !== group.id)
  const chosen = targets.find((target) => target.id === chosenId)
  // Credit carries over only into another course: in the same course the invoices already paid keep covering the new group
  const movable = chosen && chosen.course.id !== group.course.id ? movableCredit.data : null
  // Nothing unused means nothing to carry over: the box explains why, and the move sends no credit
  const paid = movable && movable.amount_minor > 0 ? movable : null
  const creditField = creditText ?? (paid ? fromMinorUnits(paid.amount_minor) : '')

  // What the new credit did straight away: the open invoices it paid, and what it keeps for later
  const describeCredit = (credit: MoveStudentResult['credit']) => {
    if (!credit) return ''
    const count = credit.paid_invoices + credit.part_paid_invoices
    const isMoney = isPaymentCurrency(credit.currency)
    const paidText = count > 0 && isMoney ? m.creditPaid({ applied: formatMoney({ minor: credit.applied_minor, currency: credit.currency }), count }) : ''
    const keptText = credit.left_minor > 0 && isMoney ? m.creditKept(formatMoney({ minor: credit.left_minor, currency: credit.currency })) : ''
    return `${paidText}${keptText}`
  }

  const handleSubmit = form.handleSubmit(({ group_id: targetGroupId }) => {
    const creditMinor = paid ? toMinorUnits(creditField) : 0
    if (paid && (creditMinor === null || creditMinor > paid.amount_minor)) {
      setCreditError(m.creditBetween(formatMoney({ minor: paid.amount_minor, currency: paid.currency })))
      return
    }
    setCreditError(null)
    const targetName = chosen?.name ?? m.theOtherGroup
    moveStudent.mutate(paid ? { group_id: targetGroupId, credit_minor: creditMinor ?? 0 } : { group_id: targetGroupId }, {
      onSuccess: (result) => onMoved(`${m.movedTo({ name: getStudentName(enrolment.student), target: targetName })}${describeCredit(result.credit)}`),
    })
  })

  if (groups.status === 'error') return <LoadError what="groups" onRetry={() => void groups.refetch()} />

  return (
    <form className="flex min-h-0 flex-col" noValidate onSubmit={handleSubmit}>
      <div className="grid gap-4 overflow-y-auto px-6 py-5">
        <SelectField
          id={targetId}
          label={m.group}
          disabled={moveStudent.isPending}
          error={getFieldError({ fieldName: 'group_id', formErrors: form.formState.errors, backendError: moveStudent.error })}
          {...form.register('group_id')}
        >
          <option value="">{m.chooseAGroup}</option>
          {targets.map((target) => (
            // A full group would refuse the student, so it shows but can't be chosen
            <option key={target.id} value={target.id} disabled={isGroupFull(target)}>
              {getTargetLabel(target)}
            </option>
          ))}
        </SelectField>
        {groups.hasNextPage ? (
          <button type="button" className="button button--ghost min-h-10 justify-self-start px-4 text-base" disabled={groups.isFetchingNextPage} onClick={() => void groups.fetchNextPage()}>
            {groups.isFetchingNextPage ? m.loading : m.loadMoreGroups}
          </button>
        ) : null}
        {movable && !paid ? <p className="rounded-xl bg-mist px-4 py-3.5 text-[0.95rem] text-ink-2">{m.nothingUnused}</p> : null}
        {paid ? (
          <MoveCreditField
            id={creditId}
            course={group.course.name}
            paid={paid}
            value={creditField}
            disabled={moveStudent.isPending}
            error={creditError ?? getFieldError({ fieldName: 'credit_minor', formErrors: form.formState.errors, backendError: moveStudent.error })}
            onChange={setCreditText}
          />
        ) : null}
        {moveStudent.isError ? <FormAlert>{getErrorMessage(moveStudent.error)}</FormAlert> : null}
      </div>
      <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-rule px-6 py-4">
        <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={onCancel}>
          {m.cancel}
        </button>
        <button type="submit" className="button button--primary min-h-11 px-5 text-base" disabled={moveStudent.isPending}>
          {m.moveStudent}
        </button>
      </footer>
    </form>
  )
}

interface MoveCreditFieldProps {
  id: string
  course: string
  paid: MovableCredit
  value: string
  disabled: boolean
  error?: string
  onChange: (value: string) => void
}

/** What the student paid for the course they leave, and how much of it they keep as credit for the new one */
function MoveCreditField({ id, course, paid, value, disabled, error, onChange }: MoveCreditFieldProps) {
  const m = useMessages(groupMoveDialogMessages)
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  return (
    <div className="grid gap-1.5 rounded-xl bg-mist px-4 py-3.5">
      <p className="font-[650]">{m.unusedOf({ course, amount: formatMoney({ minor: paid.amount_minor, currency: paid.currency }) })}</p>
      <ul className="grid gap-0.5 text-[0.9rem] text-ink-2">
        {paid.lines.map((line) => (
          <li key={line.invoice_id} className="tabular">
            {m.creditLine({ description: line.description, paid: formatMoney({ minor: line.amount_minor, currency: paid.currency }), left: line.unused_days, total: line.total_days, credit: formatMoney({ minor: line.credit_minor, currency: paid.currency }) })}
          </li>
        ))}
      </ul>
      <p className="mb-1 text-[0.9rem] text-ink-3">{m.onlyRunningPeriods}</p>
      <label className="text-[0.987rem] font-[650]" htmlFor={id}>
        {m.creditLabel(paid.currency)}
      </label>
      <input
        id={id}
        className={`${INPUT_CLASS} max-w-[200px] bg-white`}
        inputMode="decimal"
        value={value}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${hintId} ${errorId}` : hintId}
        onChange={(event) => onChange(event.target.value)}
      />
      <p id={hintId} className="text-[0.9rem] text-ink-2">
        {m.creditHint}
      </p>
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </div>
  )
}
