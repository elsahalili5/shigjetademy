import { useId, useRef } from 'react'
import type { FormEvent } from 'react'
import { Mail } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { OWNER_MESSAGE_MAX_LENGTH, OWNER_MESSAGE_SUBJECT_MAX_LENGTH } from '@shigjetademy/shared/organization'
import type { MessageOwnerInput } from '@shigjetademy/shared/organization'
import { FormAlert } from '#/components/FormAlert'
import { FormDialog } from '#/components/FormDialog'
import { FormDialogFooter } from '#/components/FormDialogFooter'
import { getErrorMessage, getFieldError } from '#/lib/error-message'
import { useMessages } from '#/lib/i18n'
import { FieldError, INPUT_CLASS } from '#/modules/auth/components/auth-field'
import { useMessageOwner } from '../hooks/use-message-owner'
import { EMPTY_OWNER_MESSAGE, useMessageOwnerForm } from '../hooks/use-message-owner-form'
import { messageOwnerDialogMessages } from './message-owner-dialog.messages'

interface MessageOwnerDialogProps {
  organizationId: string
  owner: { name: string; email: string }
}

/** A button on a client's page that opens a form for writing to that school's owner */
export function MessageOwnerDialog({ organizationId, owner }: MessageOwnerDialogProps) {
  const m = useMessages(messageOwnerDialogMessages)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const form = useMessageOwnerForm()
  const messageOwner = useMessageOwner()
  const ids = { subject: useId(), message: useId() }
  const { errors } = form.formState
  const fieldError = (fieldName: keyof MessageOwnerInput) => getFieldError<MessageOwnerInput>({ fieldName, formErrors: errors, backendError: messageOwner.error })

  const handleOpen = () => {
    messageOwner.reset()
    dialogRef.current?.showModal()
  }

  const handleClose = () => dialogRef.current?.close()

  const handleSend = (input: MessageOwnerInput) => {
    messageOwner.mutate(
      { organizationId, ...input },
      {
        onSuccess: () => {
          toast.success(m.sent({ name: owner.name }))
          form.reset(EMPTY_OWNER_MESSAGE)
          handleClose()
        },
      },
    )
  }

  // Built when the form is sent, not while rendering, since sending closes the dialog through its ref
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => void form.handleSubmit(handleSend)(event)

  return (
    <>
      <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={handleOpen}>
        <Mail size={17} strokeWidth={2} aria-hidden="true" />
        {m.messageOwner}
      </button>
      <FormDialog dialogRef={dialogRef} title={m.title} subtitle={m.subtitle(owner)} onClose={handleClose}>
        <form className="flex min-h-0 flex-col" noValidate onSubmit={handleSubmit}>
          <div className="grid gap-4 overflow-y-auto px-6 py-5">
            <div className="grid gap-1.5">
              <label className="text-[0.987rem] font-[650]" htmlFor={ids.subject}>
                {m.subject}
              </label>
              <input id={ids.subject} className={INPUT_CLASS} type="text" maxLength={OWNER_MESSAGE_SUBJECT_MAX_LENGTH} disabled={messageOwner.isPending} {...form.register('subject')} />
              {fieldError('subject') ? <FieldError id={`${ids.subject}-error`}>{fieldError('subject')}</FieldError> : null}
            </div>
            <div className="grid gap-1.5">
              <label className="text-[0.987rem] font-[650]" htmlFor={ids.message}>
                {m.message}
              </label>
              <textarea id={ids.message} className={`${INPUT_CLASS} min-h-40 py-3`} rows={7} maxLength={OWNER_MESSAGE_MAX_LENGTH} disabled={messageOwner.isPending} {...form.register('message')} />
              {fieldError('message') ? <FieldError id={`${ids.message}-error`}>{fieldError('message')}</FieldError> : null}
            </div>
            {messageOwner.isError && !fieldError('subject') && !fieldError('message') ? <FormAlert>{getErrorMessage(messageOwner.error)}</FormAlert> : null}
          </div>
          <FormDialogFooter submitLabel={m.send} isPending={messageOwner.isPending} onCancel={handleClose} />
        </form>
      </FormDialog>
    </>
  )
}
