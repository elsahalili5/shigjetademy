import { FormAlert } from '#/components/FormAlert'
import { getErrorMessage } from '#/lib/error-message'
import { useResendVerification } from '../hooks/use-resend-verification'
import { FormSuccess } from './form-success'
import { useMessages } from '#/lib/i18n'
import { resendButtonMessages } from './resend-verification-button.messages'

interface ResendVerificationButtonProps {
  email: string
}

/** Sends the confirmation link again; the server allows one a minute */
export function ResendVerificationButton({ email }: ResendVerificationButtonProps) {
  const m = useMessages(resendButtonMessages)
  const resend = useResendVerification()

  return (
    <div className="grid justify-items-start gap-2.5">
      <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={() => resend.mutate({ email })} disabled={resend.isPending}>
        {resend.isPending ? m.sending : m.resend}
      </button>
      {resend.isSuccess ? <FormSuccess>{m.sent}</FormSuccess> : null}
      {resend.isError ? <FormAlert>{getErrorMessage(resend.error)}</FormAlert> : null}
    </div>
  )
}
