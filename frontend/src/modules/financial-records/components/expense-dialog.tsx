import { useId, useState } from 'react'
import type { FormEvent, RefObject } from 'react'
import { EXPENSE_CATEGORIES } from '@shigjetademy/shared/financial-records'
import type { ExpenseCategory } from '@shigjetademy/shared/financial-records'
import { PAYMENT_CURRENCIES } from '@shigjetademy/shared/money'
import type { PaymentCurrency } from '@shigjetademy/shared/money'
import { isApiError } from '#/api/client'
import { FormAlert } from '#/components/FormAlert'
import { FormDialog } from '#/components/FormDialog'
import { FormDialogFooter } from '#/components/FormDialogFooter'
import { FormField } from '#/components/FormField'
import { SelectField } from '#/components/SelectField'
import { fieldProps } from '#/lib/field-props'
import { INPUT_CLASS } from '#/modules/auth/components/auth-field'
import { useSaveExpense } from '../hooks/use-expense-actions'
import { EXPENSE_CATEGORY_LABELS, readExpenseForm } from '../utils/expense-form'
import type { ExpenseFormErrors, ExpenseFormValues } from '../utils/expense-form'
import { useMessages, localized } from '#/lib/i18n'
import { expenseDialogMessages } from './expense-dialog.messages'

interface ExpenseDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>
  organizationId: string
  /** The form opens on these values; the dialog is keyed by what it edits, so a changed expense starts fresh */
  initialValues: ExpenseFormValues
  /** Left out to add a new expense */
  expenseId?: string
}

const FALLBACK = localized({ en: { error: 'We couldn’t save the expense. Try again in a moment.' }, sq: { error: 'Nuk mundëm ta ruanim shpenzimin. Provoni përsëri pas pak.' } })

const isCategory = (value: string): value is ExpenseCategory => EXPENSE_CATEGORIES.some((category) => category === value)

const isCurrency = (value: string): value is PaymentCurrency => PAYMENT_CURRENCIES.some((currency) => currency === value)

/** Adds an expense, or changes one that is still on record */
export function ExpenseDialog({ dialogRef, organizationId, initialValues, expenseId }: ExpenseDialogProps) {
  const m = useMessages(expenseDialogMessages)
  const save = useSaveExpense(organizationId)
  // Every expense row has its own dialog, so the ids can't be shared
  const idPrefix = useId()
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState<ExpenseFormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)

  const handleClose = () => dialogRef.current?.close()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = readExpenseForm(values)
    if ('errors' in result) {
      setErrors(result.errors)
      return
    }
    setErrors({})
    setFormError(null)
    save.mutate(
      { input: result.input, expenseId },
      {
        onSuccess: () => {
          // A new expense leaves the form empty for the next one; an edited one keeps what was saved
          if (!expenseId) setValues(initialValues)
          handleClose()
        },
        onError: (error) => setFormError(isApiError(error) ? (error.response?.data?.error ?? FALLBACK.error) : FALLBACK.error),
      },
    )
  }

  const fieldId = (name: keyof ExpenseFormValues) => `${idPrefix}-${name}`

  const field = (name: keyof ExpenseFormValues) => ({ id: fieldId(name), ...fieldProps({ id: fieldId(name), error: errors[name], isPending: save.isPending }) })

  return (
    <FormDialog dialogRef={dialogRef} title={expenseId ? m.editExpense : m.addExpense} subtitle={m.aCostOfThe} onClose={handleClose}>
      <form className="flex min-h-0 flex-col" onSubmit={handleSubmit} noValidate>
        <div className="grid gap-4 overflow-y-auto px-6 py-5">
          {formError ? <FormAlert>{formError}</FormAlert> : null}
          <div className="grid grid-cols-2 gap-4 max-[520px]:grid-cols-1">
            <FormField id={fieldId('incurredOn')} label={m.date} error={errors.incurredOn}>
              <input type="date" className={INPUT_CLASS} value={values.incurredOn} onChange={(event) => setValues({ ...values, incurredOn: event.target.value })} {...field('incurredOn')} />
            </FormField>
            <SelectField
              label={m.category}
              error={errors.category}
              value={values.category}
              onChange={(event) => isCategory(event.target.value) && setValues({ ...values, category: event.target.value })}
              {...field('category')}
            >
              {EXPENSE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {EXPENSE_CATEGORY_LABELS[category]}
                </option>
              ))}
            </SelectField>
          </div>
          <FormField id={fieldId('description')} label={m.description} error={errors.description}>
            <input className={INPUT_CLASS} maxLength={200} value={values.description} onChange={(event) => setValues({ ...values, description: event.target.value })} {...field('description')} />
          </FormField>
          <FormField id={fieldId('supplier')} label={m.supplier} hint="optional" error={errors.supplier}>
            <input className={INPUT_CLASS} maxLength={120} value={values.supplier} onChange={(event) => setValues({ ...values, supplier: event.target.value })} {...field('supplier')} />
          </FormField>
          <div className="grid grid-cols-[1fr_auto] gap-4">
            <FormField id={fieldId('amount')} label={m.amount} error={errors.amount}>
              <input className={INPUT_CLASS} inputMode="decimal" value={values.amount} onChange={(event) => setValues({ ...values, amount: event.target.value })} {...field('amount')} />
            </FormField>
            <SelectField
              label={m.currency}
              error={errors.currency}
              value={values.currency}
              onChange={(event) => isCurrency(event.target.value) && setValues({ ...values, currency: event.target.value })}
              {...field('currency')}
            >
              {PAYMENT_CURRENCIES.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </SelectField>
          </div>
        </div>
        <FormDialogFooter submitLabel={expenseId ? m.saveChanges : m.addExpense} isPending={save.isPending} onCancel={handleClose} />
      </form>
    </FormDialog>
  )
}
