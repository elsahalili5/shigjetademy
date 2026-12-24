import { useMutation } from '@tanstack/react-query'
import { authApi } from '../api/auth-api'

/** Asks for a reset link; the server answers the same whether or not the account exists */
export function useForgotPassword() {
  return useMutation({ mutationFn: authApi.forgotPassword })
}
