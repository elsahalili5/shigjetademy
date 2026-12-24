import { createFileRoute } from '@tanstack/react-router'
import { useTitle } from '#/lib/use-title'
import { ResetPasswordForm } from '#/modules/auth/components/reset-password-form'

type ResetPasswordSearch = {
  token?: string
}

export const Route = createFileRoute('/(auth)/reset-password')({
  validateSearch: (search: Record<string, unknown>): ResetPasswordSearch => (typeof search.token === 'string' && search.token ? { token: search.token } : {}),
  component: ResetPasswordPage,
})

function ResetPasswordPage() {
  useTitle('Choose a new password · Shigjetademy')
  const { token } = Route.useSearch()
  return <ResetPasswordForm token={token ?? null} />
}
