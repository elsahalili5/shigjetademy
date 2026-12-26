import type { RefObject } from 'react'
import { Users } from 'lucide-react'
import type { DiscussionSpace, DiscussionTopicDetail } from '@shigjetademy/shared/discussions'
import { EmptyMessage } from '#/components/EmptyMessage'
import { FormDialog } from '#/components/FormDialog'
import { LoadError } from '#/components/LoadError'
import { useCreateDiscussion } from '../hooks/use-create-discussion'
import { useDiscussionForm } from '../hooks/use-discussion-form'
import { useDiscussionSpaces } from '../hooks/use-discussion-spaces'
import { useUpdateDiscussion } from '../hooks/use-update-discussion'
import { toCreateInput, toFormValues } from '../utils/discussion-form'
import { DiscussionFormFields } from './discussion-form-fields'
import { useMessages } from '#/lib/i18n'
import { discussionFormDialogMessages } from './discussion-form-dialog.messages'

interface DiscussionFormDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>
  organizationId: string
  /** The topic to change; left out to start a new one */
  topic?: DiscussionTopicDetail
  onSaved: (topicId: string) => void
}

/** Start a new topic in one of the member's groups or courses, or change the member's own topic */
export function DiscussionFormDialog({ dialogRef, organizationId, topic, onSaved }: DiscussionFormDialogProps) {
  const m = useMessages(discussionFormDialogMessages)
  const handleClose = () => dialogRef.current?.close()

  const handleSaved = (topicId: string) => {
    handleClose()
    onSaved(topicId)
  }

  return (
    <FormDialog
      dialogRef={dialogRef}
      title={topic ? m.editTopic : m.newTopic}
      subtitle={topic ? m.changesShowToEveryone : m.startAConversationWith}
      onClose={handleClose}
    >
      {topic ? <EditTopicForm organizationId={organizationId} topic={topic} onSaved={handleSaved} onCancel={handleClose} /> : <NewTopicBody organizationId={organizationId} onSaved={handleSaved} onCancel={handleClose} />}
    </FormDialog>
  )
}

interface NewTopicBodyProps {
  organizationId: string
  onSaved: (topicId: string) => void
  onCancel: () => void
}

function NewTopicBody({ organizationId, onSaved, onCancel }: NewTopicBodyProps) {
  const m = useMessages(discussionFormDialogMessages)
  const spaces = useDiscussionSpaces(organizationId)

  if (spaces.status === 'error') return <LoadError what={m.groupsAndCourses} onRetry={() => void spaces.refetch()} />
  if (!spaces.data) return <p className="px-6 py-8 text-ink-2">{m.loading}</p>
  const postable = spaces.data.filter((space) => space.can_post)
  if (postable.length === 0) {
    return (
      <>
        <EmptyMessage icon={Users} title={m.thereIsNowhereYou} text={m.youCanStartTopics} />
        <footer className="flex justify-end border-t border-rule px-6 py-4">
          <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={onCancel}>
            {m.close}
          </button>
        </footer>
      </>
    )
  }
  return <NewTopicForm organizationId={organizationId} spaces={postable} onSaved={onSaved} onCancel={onCancel} />
}

interface NewTopicFormProps {
  organizationId: string
  spaces: DiscussionSpace[]
  onSaved: (topicId: string) => void
  onCancel: () => void
}

function NewTopicForm({ organizationId, spaces, onSaved, onCancel }: NewTopicFormProps) {
  const m = useMessages(discussionFormDialogMessages)
  const form = useDiscussionForm({ defaultValues: toFormValues({ topic: null, spaces }) })
  const createDiscussion = useCreateDiscussion(organizationId)

  const handleSubmit = form.handleSubmit((values) => {
    const input = toCreateInput({ values, spaces })
    if (!input) return
    createDiscussion.mutate(input, {
      onSuccess: (saved) => {
        form.reset(toFormValues({ topic: null, spaces }))
        onSaved(saved.id)
      },
    })
  })

  return <DiscussionFormFields form={form} spaces={spaces} submitLabel={m.postTopic} isPending={createDiscussion.isPending} error={createDiscussion.error} onSubmit={handleSubmit} onCancel={onCancel} />
}

interface EditTopicFormProps {
  organizationId: string
  topic: DiscussionTopicDetail
  onSaved: (topicId: string) => void
  onCancel: () => void
}

function EditTopicForm({ organizationId, topic, onSaved, onCancel }: EditTopicFormProps) {
  const m = useMessages(discussionFormDialogMessages)
  const form = useDiscussionForm({ defaultValues: toFormValues({ topic, spaces: [] }) })
  const updateDiscussion = useUpdateDiscussion({ organizationId, topicId: topic.id })

  const handleSubmit = form.handleSubmit((values) =>
    updateDiscussion.mutate(
      { title: values.title, body: values.body },
      {
        onSuccess: (saved) => {
          form.reset(toFormValues({ topic: saved, spaces: [] }))
          onSaved(saved.id)
        },
      },
    ),
  )

  return <DiscussionFormFields form={form} submitLabel={m.saveChanges} isPending={updateDiscussion.isPending} error={updateDiscussion.error} onSubmit={handleSubmit} onCancel={onCancel} />
}
