import { createFileRoute } from '@tanstack/react-router'
import { useTitle } from '#/lib/use-title'
import { ForgotPasswordForm } from '#/modules/auth/components/forgot-password-form'
import { useMessages } from '#/lib/i18n'
import { forgotPasswordMessages } from './-forgot-password.messages'

export const Route = createFileRoute('/(auth)/forgot-password')({
  component: ForgotPasswordPage,
})

function ForgotPasswordPage() {
  const m = useMessages(forgotPasswordMessages)
  useTitle('Reset your password · Shigjetademy')
  return (
    <>
      <h1>{m.forgotYourPassword}</h1>
      <p className="mt-2.5 text-ink-2">{m.enterTheEmailYou}</p>
      <ForgotPasswordForm />
    </>
  )
}
