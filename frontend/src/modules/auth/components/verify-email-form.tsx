import type { FormEvent } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { FormAlert } from '#/components/FormAlert'
import { getErrorMessage } from '#/lib/error-message'
import { useVerifyEmail } from '../hooks/use-verify-email'
import { SubmitButton } from './auth-form-parts'
import { ResendVerificationForm } from './resend-verification-form'
import { useMessages } from '#/lib/i18n'
import { verifyEmailMessages } from './verify-email-form.messages'

interface VerifyEmailFormProps {
  /** The token from the emailed link; missing when the address was cut short */
  token: string | null
}

/**
 * The page the emailed link opens. Confirming takes a press, not just the visit, so mail scanners that open links ahead of the reader
 * can't use it up. Then the new account is signed in and goes on to set up its organization.
 */
export function VerifyEmailForm({ token }: VerifyEmailFormProps) {
  const m = useMessages(verifyEmailMessages)
  const verify = useVerifyEmail()
  const navigate = useNavigate()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (token) verify.mutate({ token }, { onSuccess: () => void navigate({ to: '/onboarding' }) })
  }

  if (!token) {
    return (
      <>
        <h1>{m.incomplete}</h1>
        <p className="mt-2.5 text-ink-2">{m.incompleteBody}</p>
        <ResendVerificationForm />
        <LoginLink />
      </>
    )
  }

  return (
    <>
      <h1>{m.title}</h1>
      <p className="mt-2.5 text-ink-2">{m.intro}</p>
      <form className="mt-8 grid gap-4" noValidate onSubmit={handleSubmit}>
        {verify.isError ? <FormAlert>{getErrorMessage(verify.error)}</FormAlert> : null}
        <SubmitButton isPending={verify.isPending} label={m.confirm} pendingLabel={m.confirming} />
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
  const m = useMessages(verifyEmailMessages)
  return (
    <p className="mt-6 text-center text-[1.065rem] text-ink-2">
      <Link to="/login" className="font-[650] text-green-deep">
        {m.goLogin}
      </Link>
    </p>
  )
}
