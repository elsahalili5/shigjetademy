import { createFileRoute } from '@tanstack/react-router'
import { useTitle } from '#/lib/use-title'
import { VerifyEmailForm } from '#/modules/auth/components/verify-email-form'

type VerifyEmailSearch = {
  token?: string
}

export const Route = createFileRoute('/(auth)/verify-email')({
  validateSearch: (search: Record<string, unknown>): VerifyEmailSearch => (typeof search.token === 'string' && search.token ? { token: search.token } : {}),
  component: VerifyEmailPage,
})

function VerifyEmailPage() {
  useTitle('Confirm your email · Shigjetademy')
  const { token } = Route.useSearch()
  return <VerifyEmailForm token={token ?? null} />
}
