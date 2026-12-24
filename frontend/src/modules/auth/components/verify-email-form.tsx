import type { FormEvent } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { FormAlert } from '#/components/FormAlert'
import { getErrorMessage } from '#/lib/error-message'
import { useVerifyEmail } from '../hooks/use-verify-email'
import { SubmitButton } from './auth-form-parts'
import { ResendVerificationForm } from './resend-verification-form'

interface VerifyEmailFormProps {
  /** The token from the emailed link; missing when the address was cut short */
  token: string | null
}

/**
 * The page the emailed link opens. Confirming takes a press, not just the visit, so mail scanners that open links ahead of the reader
 * can't use it up. Then the new account is signed in and goes on to set up its organization.
 */
export function VerifyEmailForm({ token }: VerifyEmailFormProps) {
  const verify = useVerifyEmail()
  const navigate = useNavigate()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (token) verify.mutate({ token }, { onSuccess: () => void navigate({ to: '/onboarding' }) })
  }

  if (!token) {
    return (
      <>
        <h1>This link is incomplete</h1>
        <p className="mt-2.5 text-ink-2">Open the link from the email again, or enter your email to get a new one.</p>
        <ResendVerificationForm />
        <LoginLink />
      </>
    )
  }

  return (
    <>
      <h1>Confirm your email</h1>
      <p className="mt-2.5 text-ink-2">One last step before you set up your school.</p>
      <form className="mt-8 grid gap-4" noValidate onSubmit={handleSubmit}>
        {verify.isError ? <FormAlert>{getErrorMessage(verify.error)}</FormAlert> : null}
        <SubmitButton isPending={verify.isPending} label="Confirm my email" pendingLabel="Confirming…" />
      </form>
      {verify.isError ? (
        <>
          <ResendVerificationForm />
          <LoginLink />
        </>
      ) : null}
    </>
  )
}

function LoginLink() {
  return (
    <p className="mt-6 text-center text-[1.065rem] text-ink-2">
      <Link to="/login" className="font-[650] text-green-deep">
        Go to log in
      </Link>
    </p>
  )
}
