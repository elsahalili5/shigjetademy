import { useMutation } from '@tanstack/react-query'
import type { DemoRole } from '@shigjetademy/shared/auth'
import { authApi } from '#/modules/auth/api/auth-api'
import { useAuth } from '#/modules/auth/hooks/use-auth'

/** Signs the visitor in to the demo school as the role they picked; someone signed in to a real account is signed out of it first */
export function useOpenDemo() {
  const auth = useAuth()
  return useMutation({
    mutationFn: async (role: DemoRole) => {
      if (auth.status === 'authenticated' && !auth.user.is_demo) await auth.logout()
      return authApi.demoLogin({ role })
    },
    onSuccess: (session) => auth.setSession(session),
  })
}
