import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { resendVerificationSchema } from '@shigjetademy/shared/auth'
import { FormAlert } from '#/components/FormAlert'
import { getErrorMessage, getFieldError } from '#/lib/error-message'
import { useResendVerification } from '../hooks/use-resend-verification'
import { AuthField } from './auth-field'
import { FormSuccess } from './form-success'
import { useMessages } from '#/lib/i18n'
import { resendFormMessages } from './resend-verification-form.messages'
import { translateServerMessage } from '#/lib/server-messages'

/** For a link that no longer works: asks for the email and sends a new link to it, which replaces any older one */
export function ResendVerificationForm() {
  const m = useMessages(resendFormMessages)
  const resend = useResendVerification()
  const [email, setEmail] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const id = useId()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsed = resendVerificationSchema.safeParse({ email })
    if (!parsed.success) {
      setFormError(translateServerMessage(parsed.error.issues[0]?.message ?? m.enterEmail))
      return
    }
    setFormError(null)
    resend.mutate(parsed.data)
  }

  return (
    <form className="mt-8 grid gap-4" noValidate onSubmit={handleSubmit} aria-label={m.formLabel}>
      <AuthField
        id={id}
        label={m.email}
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder={m.emailPlaceholder}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        disabled={resend.isPending}
        error={formError ?? getFieldError<{ email: string }>({ fieldName: 'email', formErrors: {}, backendError: resend.error })}
      />
      {resend.isError ? <FormAlert>{getErrorMessage(resend.error)}</FormAlert> : null}
      {resend.isSuccess ? <FormSuccess>{m.sent}</FormSuccess> : null}
      <button type="submit" className="button button--ghost min-h-11 justify-self-start px-4 text-base" disabled={resend.isPending}>
        {resend.isPending ? m.sending : m.resend}
      </button>
    </form>
  )
}
