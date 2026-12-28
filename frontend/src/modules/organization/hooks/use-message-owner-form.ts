import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { messageOwnerSchema } from '@shigjetademy/shared/organization'
import type { MessageOwnerInput } from '@shigjetademy/shared/organization'

export const EMPTY_OWNER_MESSAGE: MessageOwnerInput = { subject: '', message: '' }

export function useMessageOwnerForm() {
  return useForm<MessageOwnerInput>({ resolver: zodResolver(messageOwnerSchema), defaultValues: EMPTY_OWNER_MESSAGE })
}
