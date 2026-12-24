import { useMutation } from '@tanstack/react-query'
import { authApi } from '../api/auth-api'
import { useAuth } from './use-auth'

/** Opens the emailed link: confirms the account and signs it in */
export function useVerifyEmail() {
  const auth = useAuth()
  return useMutation({
    mutationFn: authApi.verifyEmail,
    onSuccess: (session) => auth.setSession(session),
  })
}
