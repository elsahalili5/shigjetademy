import { useMutation } from '@tanstack/react-query'
import { authApi } from '../api/auth-api'

/** Asks for a new confirmation link; the server answers the same whether or not one was sent */
export function useResendVerification() {
  return useMutation({ mutationFn: authApi.resendVerification })
}
