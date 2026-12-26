import { MailCheck } from 'lucide-react'
import { ResendVerificationButton } from './resend-verification-button'
import { useMessages } from '#/lib/i18n'
import { checkEmailMessages } from './check-email.messages'

interface CheckEmailProps {
  email: string
  onChangeEmail: () => void
}

/** After sign-up: the account waits until the link emailed to this address is opened */
export function CheckEmail({ email, onChangeEmail }: CheckEmailProps) {
  const m = useMessages(checkEmailMessages)
  return (
    <>
      <MailCheck size={36} strokeWidth={1.6} className="text-green-deep" aria-hidden="true" />
      <h1 className="mt-4">{m.title}</h1>
      <p className="mt-2.5 text-ink-2">
        {m.sentTo} <strong className="font-semibold text-ink">{email}</strong>{m.body}
      </p>
      <div className="mt-8 grid gap-5">
        <ResendVerificationButton email={email} />
        <p className="text-ink-2">
          {m.wrong}{' '}
          <button type="button" className="font-[650] text-green-deep underline-offset-2 hover:underline" onClick={onChangeEmail}>
            {m.another}
          </button>
        </p>
      </div>
    </>
  )
}
