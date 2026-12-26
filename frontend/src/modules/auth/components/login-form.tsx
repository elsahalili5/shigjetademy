import { useId } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { EMAIL_NOT_VERIFIED_CODE } from '@shigjetademy/shared/auth'
import type { LoginUserInput } from '@shigjetademy/shared/auth'
import { FormAlert } from '#/components/FormAlert'
import { getErrorCode, getErrorMessage, getFieldError } from '#/lib/error-message'
import { useLogin } from '../hooks/use-login'
import { useLoginForm } from '../hooks/use-login-form'
import { getHomePath } from '../utils/session-user'
import { AuthField } from './auth-field'
import { SubmitButton } from './auth-form-parts'
import { ResendVerificationButton } from './resend-verification-button'
import { useMessages } from '#/lib/i18n'
import { loginFormMessages } from './login-form.messages'

interface LoginFormProps {
  /** Set when the user came from an invite link, which they return to after logging in */
  inviteToken?: string
}

export function LoginForm({ inviteToken }: LoginFormProps) {
  const m = useMessages(loginFormMessages)
  const loginForm = useLoginForm()
  const login = useLogin()
  const navigate = useNavigate()
  const ids = { email: useId(), password: useId() }
  const { errors } = loginForm.formState
  const isWaitingForEmail = getErrorCode(login.error) === EMAIL_NOT_VERIFIED_CODE

  const handleSubmit = loginForm.handleSubmit((input: LoginUserInput) => {
    login.mutate(input, {
      onSuccess: (session) => void (inviteToken ? navigate({ to: '/invite/$token', params: { token: inviteToken } }) : navigate({ to: getHomePath(session.user) })),
    })
  })

  // A server error belongs to the values that were sent; editing them clears it
  const handleEdit = () => {
    if (login.isError) login.reset()
  }

  return (
    <>
      <h1>{m.welcome}</h1>
      <p className="mt-2.5 text-ink-2">{m.intro}</p>

      <form className="mt-8 grid gap-4" noValidate onSubmit={handleSubmit} onChange={handleEdit}>
        <AuthField
          id={ids.email}
          label={m.email}
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder={m.emailPlaceholder}
          disabled={login.isPending}
          error={getFieldError<LoginUserInput>({ fieldName: 'email', formErrors: errors, backendError: login.error })}
          {...loginForm.register('email')}
        />
        <AuthField
          id={ids.password}
          label={m.password}
          type="password"
          autoComplete="current-password"
          disabled={login.isPending}
          error={getFieldError<LoginUserInput>({ fieldName: 'password', formErrors: errors, backendError: login.error })}
          {...loginForm.register('password')}
        />
        <Link to="/forgot-password" className="-mt-1 justify-self-end text-[0.95rem] font-[650] text-green-deep">
          {m.forgot}
        </Link>

        {login.isError ? <FormAlert>{getErrorMessage(login.error)}</FormAlert> : null}
        {isWaitingForEmail ? <ResendVerificationButton email={loginForm.getValues('email')} /> : null}

        <SubmitButton isPending={login.isPending} label={m.logIn} pendingLabel={m.loggingIn} />
      </form>

      <p className="mt-6 text-center text-[1.065rem] text-ink-2">
        {m.new}{' '}
        <Link to="/signup" className="font-[650] text-green-deep">
          {m.create}
        </Link>
      </p>
    </>
  )
}
