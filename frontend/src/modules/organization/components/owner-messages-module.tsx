import { useId } from 'react'
import type { FormEvent } from 'react'
import { Mail, Send } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { OWNER_MESSAGE_MAX_LENGTH, OWNER_MESSAGE_SUBJECT_MAX_LENGTH } from '@shigjetademy/shared/organization'
import type { SentOwnerMessage } from '@shigjetademy/shared/organization'
import { DashboardPageHeader } from '#/components/DashboardPageHeader'
import { EmptyMessage } from '#/components/EmptyMessage'
import { FormAlert } from '#/components/FormAlert'
import { LoadError } from '#/components/LoadError'
import { SectionCard } from '#/components/SectionCard'
import { SkeletonRows } from '#/components/SkeletonRows'
import { getErrorMessage, getFieldError } from '#/lib/error-message'
import { formatDateTime } from '#/lib/format'
import { useMessages } from '#/lib/i18n'
import { FieldError, INPUT_CLASS } from '#/modules/auth/components/auth-field'
import { useClients } from '../hooks/use-clients'
import { useMessageOwner } from '../hooks/use-message-owner'
import { EMPTY_OWNER_MESSAGE_FORM, useOwnerMessageForm } from '../hooks/use-owner-message-form'
import type { OwnerMessageFormValues } from '../hooks/use-owner-message-form'
import { useOwnerMessages } from '../hooks/use-owner-messages'
import { ownerMessagesModuleMessages } from './owner-messages-module.messages'

/** The platform admin's Messages: write to any school's owner, and see what was sent */
export function OwnerMessagesModule() {
  const m = useMessages(ownerMessagesModuleMessages)
  const sent = useOwnerMessages()

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto">
      <DashboardPageHeader icon={Mail} title={m.messages} subtitle={m.subtitle} />
      <div className="grid max-w-[980px] gap-5 px-[clamp(20px,3.4vw,44px)] pb-10">
        <SectionCard title={m.newMessage}>
          <OwnerMessageForm />
        </SectionCard>
        <SectionCard title={m.sentTitle}>
          <p className="px-5 pt-4 text-[0.93rem] text-ink-3">{m.sentHint}</p>
          {sent.status === 'error' ? <LoadError what="messages" onRetry={() => void sent.refetch()} /> : null}
          {sent.status === 'pending' ? <SkeletonRows /> : null}
          {sent.data ? <SentList messages={sent.data} /> : null}
        </SectionCard>
      </div>
    </div>
  )
}

function OwnerMessageForm() {
  const m = useMessages(ownerMessagesModuleMessages)
  const clients = useClients()
  const form = useOwnerMessageForm()
  const messageOwner = useMessageOwner()
  const ids = { school: useId(), subject: useId(), message: useId() }
  const { errors } = form.formState
  const fieldError = (fieldName: keyof OwnerMessageFormValues) => getFieldError<OwnerMessageFormValues>({ fieldName, formErrors: errors, backendError: messageOwner.error })
  const pickedId = form.watch('organization_id')
  const owner = clients.data?.find((client) => client.id === pickedId)?.owner ?? null

  const handleSend = ({ organization_id: organizationId, subject, message }: OwnerMessageFormValues) => {
    messageOwner.mutate(
      { organizationId, subject, message },
      {
        onSuccess: ({ sent_to: sentTo }) => {
          toast.success(m.sent({ name: sentTo.name }))
          form.reset(EMPTY_OWNER_MESSAGE_FORM)
        },
      },
    )
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => void form.handleSubmit(handleSend)(event)

  return (
    <form className="grid gap-4 px-5 py-5" noValidate onSubmit={handleSubmit}>
      <div className="grid gap-1.5">
        <label className="text-[0.987rem] font-[650]" htmlFor={ids.school}>
          {m.school}
        </label>
        <select id={ids.school} className={`${INPUT_CLASS} max-w-[420px]`} disabled={messageOwner.isPending} {...form.register('organization_id')}>
          <option value="">{m.chooseSchool}</option>
          {clients.data?.map((client) => (
            <option key={client.id} value={client.id} disabled={!client.owner}>
              {client.owner ? client.name : `${client.name} (${m.noOwner})`}
            </option>
          ))}
        </select>
        {owner ? <p className="text-[0.93rem] text-ink-3">{m.to({ name: `${owner.first_name} ${owner.last_name}`, email: owner.email })}</p> : null}
        {fieldError('organization_id') ? <FieldError id={`${ids.school}-error`}>{fieldError('organization_id')}</FieldError> : null}
      </div>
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
      <div>
        <button type="submit" className="button button--primary min-h-11 px-5 text-base" disabled={messageOwner.isPending}>
          <Send size={16} strokeWidth={2} aria-hidden="true" />
          {messageOwner.isPending ? m.sending : m.send}
        </button>
      </div>
    </form>
  )
}

interface SentListProps {
  messages: SentOwnerMessage[]
}

function SentList({ messages }: SentListProps) {
  const m = useMessages(ownerMessagesModuleMessages)
  if (messages.length === 0) return <EmptyMessage icon={Mail} title={m.nothingSent} text={m.nothingSentHint} />
  return (
    <ul className="mt-2 grid" aria-label={m.sentMessages}>
      {messages.map((message) => (
        <li key={message.id} className="grid gap-0.5 border-t border-rule px-5 py-3.5 first:border-t-0">
          <span className="font-semibold">{message.subject}</span>
          <span className="text-[0.93rem] text-ink-2">
            {message.organization?.name ?? m.removedSchool}
            {message.owner ? ` · ${message.owner.name} (${message.owner.email})` : ''}
          </span>
          <span className="text-[0.87rem] text-ink-3">
            {formatDateTime(message.sent_at)}
            {message.sent_by ? ` · ${m.sentBy(message.sent_by)}` : ''}
          </span>
        </li>
      ))}
    </ul>
  )
}
