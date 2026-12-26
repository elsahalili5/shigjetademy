import { useId } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { RESET_LINK_INVALID_CODE } from '@shigjetademy/shared/auth'
import { FormAlert } from '#/components/FormAlert'
import { getErrorCode, getErrorMessage, getFieldError } from '#/lib/error-message'
import { useResetPassword } from '../hooks/use-reset-password'
import { useResetPasswordForm } from '../hooks/use-reset-password-form'
import type { ResetPasswordFormValues } from '../hooks/use-reset-password-form'
import { getHomePath } from '../utils/session-user'
import { AuthField } from './auth-field'
import { SubmitButton } from './auth-form-parts'
import { ForgotPasswordForm } from './forgot-password-form'
import { useMessages } from '#/lib/i18n'
import { resetPasswordMessages } from './reset-password-form.messages'

interface ResetPasswordFormProps {
  /** The token from the emailed link; missing when the address was cut short */
  token: string | null
}

/** The page the reset email opens: choose a new password, then go in signed in */
export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const m = useMessages(resetPasswordMessages)
  const resetForm = useResetPasswordForm()
  const reset = useResetPassword()
  const navigate = useNavigate()
  const ids = { password: useId(), confirmPassword: useId() }
  const { errors } = resetForm.formState

  const handleSubmit = resetForm.handleSubmit(({ password }: ResetPasswordFormValues) => {
    if (!token) return
    reset.mutate({ token, password }, { onSuccess: (session) => void navigate({ to: getHomePath(session.user) }) })
  })

  if (!token) {
    return (
      <>
        <h1>{m.incomplete}</h1>
        <p className="mt-2.5 text-ink-2">{m.incompleteBody}</p>
        <ForgotPasswordForm />
      </>
    )
  }

  if (getErrorCode(reset.error) === RESET_LINK_INVALID_CODE) {
    return (
      <>
        <h1>{m.newLink}</h1>
        <ForgotPasswordForm notice={getErrorMessage(reset.error)} />
      </>
    )
  }

  return (
    <>
      <h1>{m.title}</h1>
      <p className="mt-2.5 text-ink-2">{m.intro}</p>
      <form className="mt-8 grid gap-4" noValidate onSubmit={handleSubmit}>
        <AuthField
          id={ids.password}
          label={m.newPassword}
          type="password"
          autoComplete="new-password"
          placeholder={m.atLeast8}
          disabled={reset.isPending}
          error={getFieldError<ResetPasswordFormValues>({ fieldName: 'password', formErrors: errors, backendError: reset.error })}
          {...resetForm.register('password')}
        />
        <AuthField
          id={ids.confirmPassword}
          label={m.confirm}
          type="password"
          autoComplete="new-password"
          disabled={reset.isPending}
          error={getFieldError<ResetPasswordFormValues>({ fieldName: 'confirm_password', formErrors: errors, backendError: reset.error })}
          {...resetForm.register('confirm_password')}
        />
        {reset.isError ? <FormAlert>{getErrorMessage(reset.error)}</FormAlert> : null}
        <SubmitButton isPending={reset.isPending} label={m.save} pendingLabel={m.saving} />
      </form>
    </>
  )
}
