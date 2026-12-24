import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { resetPasswordSchema } from '@shigjetademy/shared/auth'

// The token comes from the link, not the form, and the repeated password stays in the form
const resetPasswordFormSchema = resetPasswordSchema
  .pick({ password: true })
  .extend({ confirm_password: z.string().min(1, 'Repeat your password.') })
  .refine((values) => values.password === values.confirm_password, {
    message: 'The passwords don’t match.',
    path: ['confirm_password'],
  })

export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>

export function useResetPasswordForm() {
  return useForm<ResetPasswordFormValues>({
    defaultValues: { password: '', confirm_password: '' },
    resolver: zodResolver(resetPasswordFormSchema),
  })
}
