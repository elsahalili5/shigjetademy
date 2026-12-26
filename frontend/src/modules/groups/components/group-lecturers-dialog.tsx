import type { RefObject } from 'react'
import type { Group, GroupLecturerOption } from '@shigjetademy/shared/groups'
import { FormDialog } from '#/components/FormDialog'
import { GroupLecturersContent } from './group-lecturers-content'
import { useMessages } from '#/lib/i18n'
import { groupLecturersDialogMessages } from './group-lecturers-dialog.messages'

export type GroupLecturersDialogMode = {
  /** Null until a group's Lecturers action opens the dialog */
  group: Group | null
  openCount: number
}

interface GroupLecturersDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>
  organizationId: string
  mode: GroupLecturersDialogMode
  /** Who the substitution form offers */
  lecturers: GroupLecturerOption[]
  timeZone: string
}

/** Who teaches a group, who taught it before and who covers it */
export function GroupLecturersDialog({ dialogRef, organizationId, mode, lecturers, timeZone }: GroupLecturersDialogProps) {
  const m = useMessages(groupLecturersDialogMessages)
  const { group } = mode
  const handleClose = () => dialogRef.current?.close()

  return (
    <FormDialog dialogRef={dialogRef} title={group ? m.lecturersOf({ name: group.name }) : m.lecturers} subtitle={m.whoTeachesThisGroup} onClose={handleClose}>
      {/* A new key per opening remounts the content, so an old group's state doesn't come back */}
      {group ? <GroupLecturersContent key={mode.openCount} organizationId={organizationId} group={group} lecturers={lecturers} timeZone={timeZone} /> : null}
    </FormDialog>
  )
}
