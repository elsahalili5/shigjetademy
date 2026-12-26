import { useId } from 'react'
import type { FormEventHandler } from 'react'
import { useWatch } from 'react-hook-form'
import type { UseFormReturn } from 'react-hook-form'
import { TEST_DESCRIPTION_MAX_LENGTH, TEST_FORMATS, TEST_TITLE_MAX_LENGTH } from '@shigjetademy/shared/tests'
import { FormAlert } from '#/components/FormAlert'
import { FormDialogFooter } from '#/components/FormDialogFooter'
import { FormField } from '#/components/FormField'
import { getErrorMessage, getFieldError, getFieldErrorsFromBackendError } from '#/lib/error-message'
import { fieldProps } from '#/lib/field-props'
import { INPUT_CLASS } from '#/modules/auth/components/auth-field'
import { TEST_FORMAT_HINTS, TEST_FORMAT_LABELS } from '../utils/test-form'
import type { TestFormValues } from '../utils/test-form'
import { useMessages } from '#/lib/i18n'
import { testFormFieldsMessages } from './test-form-fields.messages'

interface TestFormFieldsProps {
  form: UseFormReturn<TestFormValues>
  submitLabel: string
  /** The school's time zone, where the day and time are read */
  timeZone: string
  /** Paper or online is chosen when the test is set, and stays */
  canChooseFormat: boolean
  isPending: boolean
  error: unknown
  onSubmit: FormEventHandler<HTMLFormElement>
  onCancel: () => void
}

/** The test form: paper or online, a title, an optional description, then when a paper test is held and its max points, or when an online test opens and closes and its time limit */
export function TestFormFields({ form, submitLabel, timeZone, canChooseFormat, isPending, error, onSubmit, onCancel }: TestFormFieldsProps) {
  const m = useMessages(testFormFieldsMessages)
  const ids = { title: useId(), description: useId(), heldDay: useId(), heldTime: useId(), closesDay: useId(), closesTime: useId(), timeLimit: useId(), maxPoints: useId() }
  const format = useWatch({ control: form.control, name: 'format' })
  const isOnline = format === 'ONLINE'
  const { errors } = form.formState
  const fieldError = (fieldName: keyof TestFormValues) => getFieldError<TestFormValues>({ fieldName, formErrors: errors, backendError: error })
  // The server checks the close as one moment, closes_at
  const closesDayError = fieldError('closes_day') ?? getFieldErrorsFromBackendError(error).closes_at

  return (
    <form className="flex min-h-0 flex-col" noValidate onSubmit={onSubmit}>
      <div className="grid gap-5 overflow-y-auto px-6 py-5">
        {canChooseFormat ? (
          <fieldset className="grid gap-1.5">
            <legend className="mb-1 text-[0.987rem] font-[650]">{m.format}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {TEST_FORMATS.map((item) => (
                <label key={item} className="flex items-start gap-3 rounded-xl border border-rule px-3 py-2.5 hover:bg-mist has-checked:border-green-deep has-checked:bg-green-wash">
                  <input type="radio" className="mt-1 size-4 accent-green-deep" value={item} disabled={isPending} {...form.register('format')} />
                  <span className="grid">
                    <span className="font-semibold">{TEST_FORMAT_LABELS[item]}</span>
                    <span className="text-[0.9rem] text-ink-3">{TEST_FORMAT_HINTS[item]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        <FormField id={ids.title} label={m.title} error={fieldError('title')}>
          <input id={ids.title} className={INPUT_CLASS} maxLength={TEST_TITLE_MAX_LENGTH} {...fieldProps({ id: ids.title, error: fieldError('title'), isPending })} {...form.register('title')} />
        </FormField>

        <FormField id={ids.description} label={m.description} hint={m.optional} error={fieldError('description')}>
          <textarea
            id={ids.description}
            className={`${INPUT_CLASS} min-h-[110px] resize-y py-3`}
            maxLength={TEST_DESCRIPTION_MAX_LENGTH}
            {...fieldProps({ id: ids.description, error: fieldError('description'), isPending })}
            {...form.register('description')}
          />
        </FormField>

        <div className="grid gap-3 sm:grid-cols-2">
          <FormField id={ids.heldDay} label={isOnline ? m.opensOn : m.day} error={fieldError('held_day')}>
            <input id={ids.heldDay} type="date" className={INPUT_CLASS} {...fieldProps({ id: ids.heldDay, error: fieldError('held_day'), isPending })} {...form.register('held_day')} />
          </FormField>
          <FormField id={ids.heldTime} label={isOnline ? m.opensAt : m.time} error={fieldError('held_time')}>
            <input id={ids.heldTime} type="time" className={INPUT_CLASS} {...fieldProps({ id: ids.heldTime, error: fieldError('held_time'), isPending })} {...form.register('held_time')} />
          </FormField>
          {isOnline ? (
            <>
              <FormField id={ids.closesDay} label={m.closesOn} error={closesDayError}>
                <input id={ids.closesDay} type="date" className={INPUT_CLASS} {...fieldProps({ id: ids.closesDay, error: closesDayError, isPending })} {...form.register('closes_day')} />
              </FormField>
              <FormField id={ids.closesTime} label={m.closesAt} error={fieldError('closes_time')}>
                <input id={ids.closesTime} type="time" className={INPUT_CLASS} {...fieldProps({ id: ids.closesTime, error: fieldError('closes_time'), isPending })} {...form.register('closes_time')} />
              </FormField>
            </>
          ) : null}
          <p className="text-[0.9rem] text-ink-3 sm:col-span-2">{m.timesIn(timeZone)}</p>
        </div>

        {isOnline ? (
          <FormField id={ids.timeLimit} label={m.timeLimitInMinutes} hint={m.optionalCountsFromWhen} error={fieldError('time_limit')}>
            <input id={ids.timeLimit} inputMode="numeric" className={`${INPUT_CLASS} w-32`} {...fieldProps({ id: ids.timeLimit, error: fieldError('time_limit'), isPending })} {...form.register('time_limit')} />
          </FormField>
        ) : (
          <FormField id={ids.maxPoints} label={m.maxPoints} error={fieldError('max_points')}>
            <input id={ids.maxPoints} inputMode="numeric" className={`${INPUT_CLASS} w-32`} {...fieldProps({ id: ids.maxPoints, error: fieldError('max_points'), isPending })} {...form.register('max_points')} />
          </FormField>
        )}

        {isOnline ? <p className="text-[0.9rem] text-ink-3">{m.addTheQuestionsOn}</p> : null}

        {error ? <FormAlert>{getErrorMessage(error)}</FormAlert> : null}
      </div>

      <FormDialogFooter submitLabel={submitLabel} isPending={isPending} onCancel={onCancel} />
    </form>
  )
}
