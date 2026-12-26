import { useId } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { PAYMENT_CURRENCIES } from '@shigjetademy/shared/money'
import type { PaymentCurrency } from '@shigjetademy/shared/money'
import { COURSE_PAYMENT_TYPES, MAX_INSTALLMENTS } from '@shigjetademy/shared/payments'
import type { CoursePaymentType } from '@shigjetademy/shared/payments'
import { SelectField } from '#/components/SelectField'
import { AuthField } from '#/modules/auth/components/auth-field'
import type { usePaymentSettings } from '../hooks/use-payment-settings'
import { useMessages, localized } from '#/lib/i18n'
import { coursePaymentSectionMessages } from './course-payment-section.messages'
import { translateFieldMessage, translateServerMessage } from '#/lib/server-messages'

const TYPE_COPY = localized({
  en: {
    FREE: { label: 'Free', hint: 'No payment is required.' },
    ONE_TIME: { label: 'One-time payment', hint: 'Students pay once for the whole course.' },
    MONTHLY: { label: 'Monthly', hint: 'A fee each month while the student is enrolled.' },
    YEARLY: { label: 'Yearly', hint: 'A fee each year while the student is enrolled.' },
    CUSTOM: { label: 'Custom plan', hint: 'You set each installment and when it falls due.' },
  } satisfies Record<CoursePaymentType, { label: string; hint: string }>,
  sq: {
    FREE: { label: "Falas", hint: "Nuk kërkohet pagesë." },
    ONE_TIME: { label: "Pagesë e njëhershme", hint: "Nxënësit paguajnë një herë për gjithë kursin." },
    MONTHLY: { label: "Mujore", hint: "Një tarifë çdo muaj sa kohë që nxënësi është i regjistruar." },
    YEARLY: { label: "Vjetore", hint: "Një tarifë çdo vit sa kohë që nxënësi është i regjistruar." },
    CUSTOM: { label: "Plan i personalizuar", hint: "Ju caktoni çdo këst dhe kur i vjen afati." },
  },
})

interface CoursePaymentSectionProps {
  settings: ReturnType<typeof usePaymentSettings>
  disabled: boolean
}

/** How this course is paid for. It belongs to the course, so each course can charge differently; changes only shape invoices issued from now on. */
export function CoursePaymentSection({ settings, disabled }: CoursePaymentSectionProps) {
  const m = useMessages(coursePaymentSectionMessages)
  const { values, errors, change } = settings
  const ids = { amount: useId(), currency: useId() }
  const isPriced = values.type === 'ONE_TIME' || values.type === 'MONTHLY' || values.type === 'YEARLY'

  return (
    <fieldset className="grid gap-3 rounded-xl border border-rule p-4" disabled={disabled}>
      <legend className="px-1 text-[1.05rem] font-[650]">{m.paymentSettings}</legend>
      <div role="radiogroup" aria-label={m.paymentType} className="grid grid-cols-2 gap-2 max-[560px]:grid-cols-1">
        {COURSE_PAYMENT_TYPES.map((type) => (
          <label key={type} className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-rule px-3 py-2.5 has-checked:border-green-deep has-checked:bg-green-wash has-focus-visible:outline-2 has-focus-visible:outline-green">
            <input type="radio" name="payment-type" value={type} checked={values.type === type} onChange={() => change({ type })} className="mt-1 size-4 accent-green-deep" />
            <span className="grid leading-tight">
              <span className="font-semibold">{TYPE_COPY[type].label}</span>
              <span className="text-[0.88rem] text-ink-2">{TYPE_COPY[type].hint}</span>
            </span>
          </label>
        ))}
      </div>

      {isPriced ? (
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,9rem)] gap-3 max-[560px]:grid-cols-1">
          <AuthField
            id={ids.amount}
            label={values.type === 'MONTHLY' ? m.pricePerMonth : values.type === 'YEARLY' ? m.pricePerYear : m.price}
            inputMode="decimal"
            autoComplete="off"
            placeholder="120.00"
            value={values.amount}
            error={translateFieldMessage(errors.amount)}
            onChange={(event) => change({ amount: event.target.value })}
          />
          <CurrencyField id={ids.currency} value={values.currency} onChange={(currency) => change({ currency })} />
        </div>
      ) : null}

      {values.type === 'CUSTOM' ? <InstallmentsEditor settings={settings} currencyId={ids.currency} /> : null}
    </fieldset>
  )
}

interface CurrencyFieldProps {
  id: string
  value: PaymentCurrency
  onChange: (currency: PaymentCurrency) => void
}

function CurrencyField({ id, value, onChange }: CurrencyFieldProps) {
  const m = useMessages(coursePaymentSectionMessages)
  return (
    <SelectField id={id} label={m.currency} value={value} onChange={(event) => onChange(PAYMENT_CURRENCIES.find((currency) => currency === event.target.value) ?? value)}>
      {PAYMENT_CURRENCIES.map((currency) => (
        <option key={currency} value={currency}>
          {currency}
        </option>
      ))}
    </SelectField>
  )
}

interface InstallmentsEditorProps {
  settings: ReturnType<typeof usePaymentSettings>
  currencyId: string
}

function InstallmentsEditor({ settings, currencyId }: InstallmentsEditorProps) {
  const m = useMessages(coursePaymentSectionMessages)
  const { values, errors, change, changeInstallment, addInstallment, removeInstallment } = settings

  return (
    <div className="grid gap-3">
      <div className="max-w-[9rem]">
        <CurrencyField id={currencyId} value={values.currency} onChange={(currency) => change({ currency })} />
      </div>
      <ol className="grid gap-3" aria-label={m.installments}>
        {values.installments.map((item, index) => (
          <li key={index} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-3 max-[560px]:grid-cols-[minmax(0,1fr)_auto]">
            <AuthField
              id={`installment-amount-${index}`}
              label={m.installmentAmount({ number: index + 1 })}
              inputMode="decimal"
              autoComplete="off"
              placeholder="50.00"
              value={item.amount}
              error={translateFieldMessage(errors.rows[index]?.amount)}
              onChange={(event) => changeInstallment({ index, changes: { amount: event.target.value } })}
            />
            <AuthField
              id={`installment-days-${index}`}
              label={m.daysAfterEnrolment}
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              value={item.days}
              error={translateFieldMessage(errors.rows[index]?.days)}
              onChange={(event) => changeInstallment({ index, changes: { days: event.target.value } })}
            />
            <button
              type="button"
              className="button button--ghost mt-[1.85rem] grid size-[50px] place-items-center px-0"
              aria-label={m.removeInstallment({ number: index + 1 })}
              disabled={values.installments.length === 1}
              onClick={() => removeInstallment(index)}
            >
              <Trash2 size={17} strokeWidth={1.9} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      {errors.installments ? (
        <p className="text-[0.92rem] font-semibold text-coral-deep" role="alert">
          {translateServerMessage(errors.installments)}
        </p>
      ) : null}
      <button type="button" className="button button--ghost min-h-11 w-fit px-4 text-base" disabled={values.installments.length >= MAX_INSTALLMENTS} onClick={addInstallment}>
        <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
        {m.addInstallment}
      </button>
    </div>
  )
}
