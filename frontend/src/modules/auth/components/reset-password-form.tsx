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

interface ResetPasswordFormProps {
  /** The token from the emailed link; missing when the address was cut short */
  token: string | null
}

/** The page the reset email opens: choose a new password, then go in signed in */
export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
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
        <h1>This link is incomplete</h1>
        <p className="mt-2.5 text-ink-2">Open the link from the email again, or enter your email to get a new one.</p>
        <ForgotPasswordForm />
      </>
    )
  }

  if (getErrorCode(reset.error) === RESET_LINK_INVALID_CODE) {
    return (
      <>
        <h1>Get a new reset link</h1>
        <ForgotPasswordForm notice={getErrorMessage(reset.error)} />
      </>
    )
  }

  return (
    <>
      <h1>Choose a new password</h1>
      <p className="mt-2.5 text-ink-2">You’ll be logged out everywhere else.</p>
      <form className="mt-8 grid gap-4" noValidate onSubmit={handleSubmit}>
        <AuthField
          id={ids.password}
          label="New password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          disabled={reset.isPending}
          error={getFieldError<ResetPasswordFormValues>({ fieldName: 'password', formErrors: errors, backendError: reset.error })}
          {...resetForm.register('password')}
        />
        <AuthField
          id={ids.confirmPassword}
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          disabled={reset.isPending}
          error={getFieldError<ResetPasswordFormValues>({ fieldName: 'confirm_password', formErrors: errors, backendError: reset.error })}
          {...resetForm.register('confirm_password')}
        />
        {reset.isError ? <FormAlert>{getErrorMessage(reset.error)}</FormAlert> : null}
        <SubmitButton isPending={reset.isPending} label="Save new password" pendingLabel="Saving…" />
      </form>
    </>
  )
}
