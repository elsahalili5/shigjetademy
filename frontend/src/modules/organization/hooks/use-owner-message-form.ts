import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { messageOwnerSchema } from '@shigjetademy/shared/organization'

/** The Messages page's form: which school's owner to write to, then the same subject and message as from a client's page */
const ownerMessageFormSchema = messageOwnerSchema.extend({ organization_id: z.string().min(1, 'Choose a school.') })

export type OwnerMessageFormValues = z.infer<typeof ownerMessageFormSchema>

export const EMPTY_OWNER_MESSAGE_FORM: OwnerMessageFormValues = { organization_id: '', subject: '', message: '' }

export function useOwnerMessageForm() {
  return useForm<OwnerMessageFormValues>({ resolver: zodResolver(ownerMessageFormSchema), defaultValues: EMPTY_OWNER_MESSAGE_FORM })
}
