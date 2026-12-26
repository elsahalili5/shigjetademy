import { useMutation } from '@tanstack/react-query'
import type { RegisterUserInput } from '@shigjetademy/shared/auth'
import { getLocale } from '#/lib/i18n'
import { authApi } from '../api/auth-api'
import { useAuth } from './use-auth'

// Signing up from an invitation returns a session straight away; otherwise the account waits for its emailed link.
// The account keeps the language the person signed up in, so its emails come in it.
export function useRegister() {
  const auth = useAuth()
  return useMutation({
    mutationFn: (input: RegisterUserInput) => authApi.register({ ...input, locale: getLocale() }),
    onSuccess: (result) => {
      if (result.status === 'SIGNED_IN') auth.setSession(result)
    },
  })
}
