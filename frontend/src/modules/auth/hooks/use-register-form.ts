import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { userRegisterSchema } from '@shigjetademy/shared/auth'
import type { RegisterUserInput } from '@shigjetademy/shared/auth'

// Repeating the password only matters in the form, so the server schema leaves it out
export const registerFormSchema = userRegisterSchema
  .extend({ confirm_password: z.string().min(1, 'Repeat your password.') })
  .refine((values) => values.password === values.confirm_password, {
    message: 'The passwords don’t match.',
    path: ['confirm_password'],
  })

export type RegisterFormValues = z.infer<typeof registerFormSchema>

/** What the sign-up endpoint takes: the form's values without the repeated password */
export const toRegisterInput = ({ confirm_password: _confirm, ...input }: RegisterFormValues): RegisterUserInput => input

export function useRegisterForm() {
  return useForm<RegisterFormValues>({
    defaultValues: { first_name: '', last_name: '', email: '', password: '', confirm_password: '' },
    resolver: zodResolver(registerFormSchema),
  })
}
