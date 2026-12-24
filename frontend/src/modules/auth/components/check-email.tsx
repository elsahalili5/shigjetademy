import { MailCheck } from 'lucide-react'
import { ResendVerificationButton } from './resend-verification-button'

interface CheckEmailProps {
  email: string
  onChangeEmail: () => void
}

/** After sign-up: the account waits until the link emailed to this address is opened */
export function CheckEmail({ email, onChangeEmail }: CheckEmailProps) {
  return (
    <>
      <MailCheck size={36} strokeWidth={1.6} className="text-green-deep" aria-hidden="true" />
      <h1 className="mt-4">Check your email</h1>
      <p className="mt-2.5 text-ink-2">
        We sent a link to <strong className="font-semibold text-ink">{email}</strong>. Open it to confirm the address and finish creating your account. The link works for 24 hours, and an account not confirmed within 7 days is removed.
      </p>
      <div className="mt-8 grid gap-5">
        <ResendVerificationButton email={email} />
        <p className="text-ink-2">
          Wrong address?{' '}
          <button type="button" className="font-[650] text-green-deep underline-offset-2 hover:underline" onClick={onChangeEmail}>
            Sign up with another email
          </button>
        </p>
      </div>
    </>
  )
}
