import { useId } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react'
import { useFieldArray, useWatch } from 'react-hook-form'
import type { UseFormReturn } from 'react-hook-form'
import { TEST_OPTION_LABEL_MAX_LENGTH, TEST_OPTIONS_MAX, TEST_QUESTION_KINDS, TEST_QUESTION_PROMPT_MAX_LENGTH } from '@shigjetademy/shared/tests'
import { FormField } from '#/components/FormField'
import { SelectField } from '#/components/SelectField'
import { fieldProps } from '#/lib/field-props'
import { INPUT_CLASS } from '#/modules/auth/components/auth-field'
import { QUESTION_KIND_HINTS, QUESTION_KIND_LABELS, getEmptyOption } from '../utils/questions-form'
import type { QuestionsFormValues } from '../utils/questions-form'
import { useMessages } from '#/lib/i18n'
import { questionFieldsMessages } from './question-fields.messages'

const ICON_BUTTON_CLASS = 'grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-mist hover:text-ink disabled:opacity-40'

interface QuestionFieldsProps {
  form: UseFormReturn<QuestionsFormValues>
  index: number
  count: number
  isDisabled: boolean
  onMove: (to: number) => void
  onRemove: () => void
}

/** One question: its kind, prompt and points, and a choice question's options with the correct ones checked */
export function QuestionFields({ form, index, count, isDisabled, onMove, onRemove }: QuestionFieldsProps) {
  const m = useMessages(questionFieldsMessages)
  const ids = { kind: useId(), prompt: useId(), points: useId(), options: useId() }
  const options = useFieldArray({ control: form.control, name: `questions.${index}.options` })
  const kind = useWatch({ control: form.control, name: `questions.${index}.kind` })
  const errors = form.formState.errors.questions?.[index]
  const number = index + 1
  // A field array's own error sits on its root
  const optionsError = errors?.options?.root?.message ?? errors?.options?.message

  // A written question has no options; a choice question needs two to start from
  const handleKindChange = (next: string) => {
    if (next === 'WRITTEN') options.replace([])
    else if (options.fields.length === 0) options.replace([getEmptyOption(), getEmptyOption()])
  }

  return (
    <li className="grid gap-4 border-b border-rule px-5 py-5 last:border-b-0">
      <div className="flex items-center gap-2">
        <h3 className="flex-1 font-semibold">{m.question(number)}</h3>
        <button type="button" className={ICON_BUTTON_CLASS} aria-label={m.moveUp({ number })} disabled={isDisabled || index === 0} onClick={() => onMove(index - 1)}>
          <ArrowUp size={17} aria-hidden="true" />
        </button>
        <button type="button" className={ICON_BUTTON_CLASS} aria-label={m.moveDown({ number })} disabled={isDisabled || index === count - 1} onClick={() => onMove(index + 1)}>
          <ArrowDown size={17} aria-hidden="true" />
        </button>
        <button type="button" className={ICON_BUTTON_CLASS} aria-label={m.removeQuestion({ number })} disabled={isDisabled} onClick={onRemove}>
          <Trash2 size={17} aria-hidden="true" />
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        <SelectField
          id={ids.kind}
          label={m.kind}
          hint={QUESTION_KIND_HINTS[kind]}
          disabled={isDisabled}
          {...form.register(`questions.${index}.kind`, { onChange: (event: { target: { value: string } }) => handleKindChange(event.target.value) })}
        >
          {TEST_QUESTION_KINDS.map((item) => (
            <option key={item} value={item}>
              {QUESTION_KIND_LABELS[item]}
            </option>
          ))}
        </SelectField>
        <FormField id={ids.points} label={m.points} error={errors?.points?.message}>
          <input id={ids.points} inputMode="numeric" className={INPUT_CLASS} {...fieldProps({ id: ids.points, error: errors?.points?.message, isPending: isDisabled })} {...form.register(`questions.${index}.points`)} />
        </FormField>
      </div>

      <FormField id={ids.prompt} label={m.question2} error={errors?.prompt?.message}>
        <textarea
          id={ids.prompt}
          className={`${INPUT_CLASS} min-h-[80px] resize-y py-3`}
          maxLength={TEST_QUESTION_PROMPT_MAX_LENGTH}
          {...fieldProps({ id: ids.prompt, error: errors?.prompt?.message, isPending: isDisabled })}
          {...form.register(`questions.${index}.prompt`)}
        />
      </FormField>

      {kind === 'WRITTEN' ? null : (
        <fieldset className="grid gap-2" aria-describedby={optionsError ? `${ids.options}-error` : undefined}>
          <legend className="mb-1 text-[0.987rem] font-[650]">{m.options}</legend>
          {options.fields.map((field, optionIndex) => {
            const labelError = errors?.options?.[optionIndex]?.label?.message
            const letter = String.fromCharCode(65 + optionIndex)
            return (
              <div key={field.id} className="grid gap-1">
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 text-[0.93rem] font-semibold whitespace-nowrap text-ink-2">
                    <input type="checkbox" className="size-4 accent-green-deep" disabled={isDisabled} {...form.register(`questions.${index}.options.${optionIndex}.is_correct`)} />
                    {m.correct}
                  </label>
                  <input
                    className={INPUT_CLASS}
                    aria-label={m.optionOf({ letter, number })}
                    aria-invalid={!!labelError}
                    maxLength={TEST_OPTION_LABEL_MAX_LENGTH}
                    disabled={isDisabled}
                    {...form.register(`questions.${index}.options.${optionIndex}.label`)}
                  />
                  <button type="button" className={ICON_BUTTON_CLASS} aria-label={m.removeOption({ letter, number })} disabled={isDisabled || options.fields.length <= 2} onClick={() => options.remove(optionIndex)}>
                    <X size={17} aria-hidden="true" />
                  </button>
                </div>
                {labelError ? <p className="text-[0.95rem] font-[550] text-coral-deep">{labelError}</p> : null}
              </div>
            )
          })}
          {optionsError ? (
            <p id={`${ids.options}-error`} className="text-[0.95rem] font-[550] text-coral-deep">
              {optionsError}
            </p>
          ) : null}
          <button
            type="button"
            className="button button--ghost min-h-9 justify-self-start px-3 text-[0.95rem]"
            disabled={isDisabled || options.fields.length >= TEST_OPTIONS_MAX}
            onClick={() => options.append(getEmptyOption())}
          >
            <Plus size={16} aria-hidden="true" /> Add option
          </button>
        </fieldset>
      )}
    </li>
  )
}
