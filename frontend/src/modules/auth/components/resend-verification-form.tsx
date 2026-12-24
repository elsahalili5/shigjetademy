import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { resendVerificationSchema } from '@shigjetademy/shared/auth'
import { FormAlert } from '#/components/FormAlert'
import { getErrorMessage, getFieldError } from '#/lib/error-message'
import { useResendVerification } from '../hooks/use-resend-verification'
import { AuthField } from './auth-field'
import { FormSuccess } from './form-success'

/** For a link that no longer works: asks for the email and sends a new link to it, which replaces any older one */
export function ResendVerificationForm() {
  const resend = useResendVerification()
  const [email, setEmail] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const id = useId()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsed = resendVerificationSchema.safeParse({ email })
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Enter your email.')
      return
    }
    setFormError(null)
    resend.mutate(parsed.data)
  }

  return (
    <form className="mt-8 grid gap-4" noValidate onSubmit={handleSubmit} aria-label="Send a new link">
      <AuthField
        id={id}
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="you@school.edu"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        disabled={resend.isPending}
        error={formError ?? getFieldError<{ email: string }>({ fieldName: 'email', formErrors: {}, backendError: resend.error })}
      />
      {resend.isError ? <FormAlert>{getErrorMessage(resend.error)}</FormAlert> : null}
      {resend.isSuccess ? <FormSuccess>If that account is waiting for confirmation, a new link is on its way. Older links no longer work.</FormSuccess> : null}
      <button type="submit" className="button button--ghost min-h-11 justify-self-start px-4 text-base" disabled={resend.isPending}>
        {resend.isPending ? 'Sending…' : 'Resend verification email'}
      </button>
    </form>
  )
}
