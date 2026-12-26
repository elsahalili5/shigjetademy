import { useId, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { FormAlert } from '#/components/FormAlert'
import { getErrorMessage, getFieldError, getFieldErrorsFromBackendError } from '#/lib/error-message'
import { useRegister } from '../hooks/use-register'
import { toRegisterInput, useRegisterForm } from '../hooks/use-register-form'
import type { RegisterFormValues } from '../hooks/use-register-form'
import { AuthField } from './auth-field'
import { CheckEmail } from './check-email'
import { SubmitButton } from './auth-form-parts'
import { useMessages } from '#/lib/i18n'
import { signupFormMessages } from './signup-form.messages'

/** Sign-up for education providers: the account comes first and waits for its emailed link; the organization is the next step */
export function SignupForm() {
  const m = useMessages(signupFormMessages)
  const registerForm = useRegisterForm()
  const register = useRegister()
  const [sentTo, setSentTo] = useState<string | null>(null)
  const ids = { firstName: useId(), lastName: useId(), email: useId(), password: useId(), confirmPassword: useId() }
  const { errors } = registerForm.formState
  // A refusal tied to a field shows under that field only
  const hasFieldError = Object.keys(getFieldErrorsFromBackendError(register.error)).length > 0

  const handleSubmit = registerForm.handleSubmit((values: RegisterFormValues) => {
    register.mutate(toRegisterInput(values), { onSuccess: (result) => setSentTo(result.status === 'VERIFY_EMAIL' ? result.email : null) })
  })

  // A server error belongs to the values that were sent; editing them clears it
  const handleEdit = () => {
    if (register.isError) register.reset()
  }

  const handleChangeEmail = () => {
    setSentTo(null)
    register.reset()
  }

  if (sentTo) return <CheckEmail email={sentTo} onChangeEmail={handleChangeEmail} />

  return (
    <>
      <p className="font-data text-[0.807rem] tracking-[0.06em] text-ink-3 uppercase">{m.step}</p>
      <h1 className="mt-3">{m.title}</h1>
      <p className="mt-2.5 text-ink-2">{m.intro}</p>

      <form className="mt-8 grid gap-4" noValidate onSubmit={handleSubmit} onChange={handleEdit}>
        <div className="grid grid-cols-2 gap-3 max-[480px]:grid-cols-1">
          <AuthField
            id={ids.firstName}
            label={m.firstName}
            autoComplete="given-name"
            disabled={register.isPending}
            error={getFieldError<RegisterFormValues>({ fieldName: 'first_name', formErrors: errors, backendError: register.error })}
            {...registerForm.register('first_name')}
          />
          <AuthField
            id={ids.lastName}
            label={m.lastName}
            autoComplete="family-name"
            disabled={register.isPending}
            error={getFieldError<RegisterFormValues>({ fieldName: 'last_name', formErrors: errors, backendError: register.error })}
            {...registerForm.register('last_name')}
          />
        </div>
        <AuthField
          id={ids.email}
          label={m.workEmail}
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder={m.emailPlaceholder}
          disabled={register.isPending}
          error={getFieldError<RegisterFormValues>({ fieldName: 'email', formErrors: errors, backendError: register.error })}
          {...registerForm.register('email')}
        />
        <AuthField
          id={ids.password}
          label={m.password}
          type="password"
          autoComplete="new-password"
          placeholder={m.atLeast8}
          disabled={register.isPending}
          error={getFieldError<RegisterFormValues>({ fieldName: 'password', formErrors: errors, backendError: register.error })}
          {...registerForm.register('password')}
        />
        <AuthField
          id={ids.confirmPassword}
          label={m.confirm}
          type="password"
          autoComplete="new-password"
          disabled={register.isPending}
          error={getFieldError<RegisterFormValues>({ fieldName: 'confirm_password', formErrors: errors, backendError: register.error })}
          {...registerForm.register('confirm_password')}
        />

        {register.isError && !hasFieldError ? <FormAlert>{getErrorMessage(register.error)}</FormAlert> : null}

        <SubmitButton isPending={register.isPending} label={m.create} pendingLabel={m.creating} />
      </form>

      <p className="mt-6 text-center text-[1.065rem] text-ink-2">
        {m.already}{' '}
        <Link to="/login" className="font-[650] text-green-deep">
          {m.logIn}
        </Link>
      </p>
    </>
  )
}
