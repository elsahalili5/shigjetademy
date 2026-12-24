import { useMutation } from '@tanstack/react-query'
import { authApi } from '../api/auth-api'
import { useAuth } from './use-auth'

// Signing up from an invitation returns a session straight away; otherwise the account waits for its emailed link
export function useRegister() {
  const auth = useAuth()
  return useMutation({
    mutationFn: authApi.register,
    onSuccess: (result) => {
      if (result.status === 'SIGNED_IN') auth.setSession(result)
    },
  })
}
