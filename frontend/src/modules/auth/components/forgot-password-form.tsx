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
import { useMessages } from '#/lib/i18n'
import { forgotPasswordMessages } from './forgot-password-form.messages'
import { translateServerMessage } from '#/lib/server-messages'

interface ForgotPasswordFormProps {
  /** Shown above the form when a reset link no longer works */
  notice?: string
}

/** Asks for the account's email and sends a reset link to it, which replaces any older one */
export function ForgotPasswordForm({ notice }: ForgotPasswordFormProps) {
  const m = useMessages(forgotPasswordMessages)
  const forgot = useForgotPassword()
  const [email, setEmail] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const id = useId()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsed = forgotPasswordSchema.safeParse({ email })
    if (!parsed.success) {
      setFormError(translateServerMessage(parsed.error.issues[0]?.message ?? m.enterEmail))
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
          disabled={forgot.isPending}
          error={formError ?? getFieldError<{ email: string }>({ fieldName: 'email', formErrors: {}, backendError: forgot.error })}
        />
        {forgot.isError ? <FormAlert>{getErrorMessage(forgot.error)}</FormAlert> : null}
        {forgot.isSuccess ? (
          <FormSuccess>{m.sent}</FormSuccess>
        ) : null}
        <SubmitButton isPending={forgot.isPending} label={m.send} pendingLabel={m.sending} />
      </form>
      <p className="mt-6 text-center text-[1.065rem] text-ink-2">
        {m.remembered}{' '}
        <Link to="/login" className="font-[650] text-green-deep">
          {m.logIn}
        </Link>
      </p>
    </>
  )
}
