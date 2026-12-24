import { useMutation } from '@tanstack/react-query'
import { authApi } from '../api/auth-api'
import { useAuth } from './use-auth'

/** Sets a new password from the emailed link and signs in */
export function useResetPassword() {
  const auth = useAuth()
  return useMutation({
    mutationFn: authApi.resetPassword,
    onSuccess: (session) => auth.setSession(session),
  })
}
