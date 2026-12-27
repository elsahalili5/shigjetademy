import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Locale } from '@shigjetademy/shared/auth'
import { setLocale } from '#/lib/i18n'
import { authApi } from '../api/auth-api'
import { useAuth } from './use-auth'
import { ME_QUERY_KEY } from './use-me-query'

/** Switches the app's language; for a signed-in person it is also saved, so their emails come in it */
export function useChooseLocale() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  const saveLocale = useMutation({
    mutationFn: authApi.updateLocale,
    onSuccess: (user) => queryClient.setQueryData(ME_QUERY_KEY, user),
  })

  const chooseLocale = (locale: Locale) => {
    setLocale(locale)
    // A demo login changes nothing, its language included
    if (auth.status === 'authenticated' && !auth.user.is_demo && auth.user.locale !== locale) saveLocale.mutate({ locale })
  }

  return { chooseLocale }
}
