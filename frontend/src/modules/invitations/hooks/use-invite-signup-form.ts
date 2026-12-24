import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { registerFormSchema } from '#/modules/auth/hooks/use-register-form'
import type { RegisterFormValues } from '#/modules/auth/hooks/use-register-form'

/** The sign-up form on an invite link: the email is the invited one and can't be changed */
export function useInviteSignupForm(email: string) {
  return useForm<RegisterFormValues>({
    defaultValues: { first_name: '', last_name: '', email, password: '', confirm_password: '' },
    resolver: zodResolver(registerFormSchema),
  })
}
