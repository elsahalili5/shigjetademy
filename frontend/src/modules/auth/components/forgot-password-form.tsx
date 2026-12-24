import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from '@tanstack/react-router'
import { forgotPasswordSchema } from '@shigjetademy/shared/auth'
import { FormAlert } from '#/components/FormAlert'
import { getErrorMessage, getFieldError } from '#/lib/error-message'
import { useForgotPassword } from '../hooks/use-forgot-password'
import { AuthField } from './auth-field'
import { SubmitButton } from './auth-form-parts'
import { FormSuccess } from './form-success'

interface ForgotPasswordFormProps {
  /** Shown above the form when a reset link no longer works */
  notice?: string
}

/** Asks for the account's email and sends a reset link to it, which replaces any older one */
export function ForgotPasswordForm({ notice }: ForgotPasswordFormProps) {
  const forgot = useForgotPassword()
  const [email, setEmail] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const id = useId()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsed = forgotPasswordSchema.safeParse({ email })
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Enter your email.')
      return
    }
    setFormError(null)
    forgot.mutate(parsed.data)
  }

  return (
    <>
      {notice ? (
        <div className="mt-6">
          <FormAlert>{notice}</FormAlert>
        </div>
      ) : null}
      <form className="mt-8 grid gap-4" noValidate onSubmit={handleSubmit} aria-label="Send a reset link">
        <AuthField
          id={id}
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@school.edu"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={forgot.isPending}
          error={formError ?? getFieldError<{ email: string }>({ fieldName: 'email', formErrors: {}, backendError: forgot.error })}
        />
        {forgot.isError ? <FormAlert>{getErrorMessage(forgot.error)}</FormAlert> : null}
        {forgot.isSuccess ? (
          <FormSuccess>If an account uses this email, a reset link is on its way. It works for 1 hour. Check your spam folder too.</FormSuccess>
        ) : null}
        <SubmitButton isPending={forgot.isPending} label="Send reset link" pendingLabel="Sending…" />
      </form>
      <p className="mt-6 text-center text-[1.065rem] text-ink-2">
        Remembered it?{' '}
        <Link to="/login" className="font-[650] text-green-deep">
          Log in
        </Link>
      </p>
    </>
  )
}
