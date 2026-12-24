import { createFileRoute } from '@tanstack/react-router'
import { useTitle } from '#/lib/use-title'
import { ForgotPasswordForm } from '#/modules/auth/components/forgot-password-form'

export const Route = createFileRoute('/(auth)/forgot-password')({
  component: ForgotPasswordPage,
})

function ForgotPasswordPage() {
  useTitle('Reset your password · Shigjetademy')
  return (
    <>
      <h1>Forgot your password?</h1>
      <p className="mt-2.5 text-ink-2">Enter the email you log in with and we’ll send you a link to choose a new one.</p>
      <ForgotPasswordForm />
    </>
  )
}
