import { FormAlert } from '#/components/FormAlert'
import { getErrorMessage } from '#/lib/error-message'
import { useResendVerification } from '../hooks/use-resend-verification'
import { FormSuccess } from './form-success'

interface ResendVerificationButtonProps {
  email: string
}

/** Sends the confirmation link again; the server allows one a minute */
export function ResendVerificationButton({ email }: ResendVerificationButtonProps) {
  const resend = useResendVerification()

  return (
    <div className="grid justify-items-start gap-2.5">
      <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={() => resend.mutate({ email })} disabled={resend.isPending}>
        {resend.isPending ? 'Sending…' : 'Resend verification email'}
      </button>
      {resend.isSuccess ? <FormSuccess>Sent. Check your inbox and spam folder. Older links no longer work.</FormSuccess> : null}
      {resend.isError ? <FormAlert>{getErrorMessage(resend.error)}</FormAlert> : null}
    </div>
  )
}
