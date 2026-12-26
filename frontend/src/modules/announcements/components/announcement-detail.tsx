import { useRef, useState } from 'react'
import { Archive, CalendarClock, Megaphone, Pencil, UserRound, Users } from 'lucide-react'
import type { AnnouncementDetail } from '@shigjetademy/shared/announcements'
import { ConfirmGroup } from '#/components/ConfirmGroup'
import { FormAlert } from '#/components/FormAlert'
import { LoadError } from '#/components/LoadError'
import { getErrorMessage } from '#/lib/error-message'
import { fullName } from '#/lib/full-name'
import { useFormatDateTime } from '#/lib/use-format-date'
import { useAnnouncement } from '../hooks/use-announcement'
import { useArchiveAnnouncement } from '../hooks/use-archive-announcement'
import { getAudienceLabel } from '../utils/audience-label'
import { AnnouncementFormDialog } from './announcement-form-dialog'
import { AnnouncementStatusChip } from './announcement-status-chip'
import { useMessages } from '#/lib/i18n'
import { announcementDetailMessages } from './announcement-detail.messages'

interface AnnouncementDetailPaneProps {
  organizationId: string
  announcementId: string
}

/** One open announcement: the notice itself, and for those who manage it who read it and how to edit or archive it */
export function AnnouncementDetailPane({ organizationId, announcementId }: AnnouncementDetailPaneProps) {
  const announcement = useAnnouncement({ organizationId, announcementId })

  if (announcement.status === 'error') return <LoadError what="announcement" onRetry={() => void announcement.refetch()} />
  if (!announcement.data) return <DetailSkeleton />
  return <LoadedAnnouncement organizationId={organizationId} announcement={announcement.data} />
}

interface LoadedAnnouncementProps {
  organizationId: string
  announcement: AnnouncementDetail
}

function LoadedAnnouncement({ organizationId, announcement }: LoadedAnnouncementProps) {
  const m = useMessages(announcementDetailMessages)
  const formatDateTime = useFormatDateTime()
  const archiveAnnouncement = useArchiveAnnouncement(organizationId)
  const editDialogRef = useRef<HTMLDialogElement>(null)
  const [isConfirmingArchive, setIsConfirmingArchive] = useState(false)
  const isEditable = announcement.can_manage && announcement.status !== 'ARCHIVED'

  const handleArchive = () =>
    archiveAnnouncement.mutate(announcement.id, { onSettled: () => setIsConfirmingArchive(false) })

  return (
    <article className="flex min-h-0 flex-1 flex-col" aria-labelledby="announcement-title">
      <header className="grid gap-3 border-b border-rule px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <h2 id="announcement-title" className="min-w-0 flex-1 text-[1.35rem] leading-tight font-[680] tracking-[-0.02em] break-words">
            {announcement.title}
          </h2>
          {announcement.can_manage && announcement.status !== 'PUBLISHED' ? <AnnouncementStatusChip status={announcement.status} /> : null}
        </div>
        <ul aria-label={m.aboutThisAnnouncement} className="flex flex-wrap items-center gap-2 text-[0.88rem]">
          <li className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-green-wash px-3 py-1 font-semibold text-green-deep">
            <Users className="flex-none" size={14} strokeWidth={2} aria-hidden="true" />
            <span className="sr-only">{m.to}</span>
            <span className="truncate">{getAudienceLabel(announcement)}</span>
          </li>
          <li className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white px-3 py-1 text-ink-2 ring-1 ring-rule">
            <UserRound className="flex-none text-ink-3" size={14} strokeWidth={2} aria-hidden="true" />
            <span className="sr-only">{m.from}</span>
            <span className="truncate">{fullName(announcement.author)}</span>
          </li>
          <li className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-ink-2 ring-1 ring-rule">
            <CalendarClock className="flex-none text-ink-3" size={14} strokeWidth={2} aria-hidden="true" />
            <span className="text-ink-3">{announcement.status === 'SCHEDULED' ? m.goesOut : m.published}</span>
            {announcement.publish_at ? <time dateTime={announcement.publish_at}>{formatDateTime(announcement.publish_at)}</time> : <span>{m.notYet}</span>}
          </li>
          {announcement.edited_at ? (
            <li className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-ink-2 ring-1 ring-rule">
              <Pencil className="flex-none text-ink-3" size={14} strokeWidth={2} aria-hidden="true" />
              <span className="text-ink-3">{m.edited}</span>
              <time dateTime={announcement.edited_at}>{formatDateTime(announcement.edited_at)}</time>
            </li>
          ) : null}
        </ul>
      </header>

      <div className="min-h-[200px] flex-1 overflow-y-auto px-5 py-5">
        <p className="whitespace-pre-wrap break-words">{announcement.body}</p>
      </div>

      {announcement.read_counts || isEditable ? (
        <footer className="grid gap-3 border-t border-rule px-5 py-4">
          {announcement.read_counts ? (
            <p className="text-[0.95rem] text-ink-2">
              {m.readBy({ read: announcement.read_counts.read_count, total: announcement.read_counts.audience_size })}
            </p>
          ) : null}
          {archiveAnnouncement.isError ? <FormAlert>{getErrorMessage(archiveAnnouncement.error)}</FormAlert> : null}
          {isEditable ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <button type="button" className="button button--ghost min-h-10 px-3.5 text-[0.95rem]" onClick={() => editDialogRef.current?.showModal()}>
                <Pencil size={16} strokeWidth={2} aria-hidden="true" />
                {m.edit}
              </button>
              {isConfirmingArchive ? (
                <ConfirmGroup label={m.archiveThisAnnouncement} question={m.hideItFromEveryone} confirmLabel={m.archive} onConfirm={handleArchive} onCancel={() => setIsConfirmingArchive(false)} />
              ) : (
                <button type="button" className="button button--ghost min-h-10 px-3.5 text-[0.95rem]" onClick={() => setIsConfirmingArchive(true)}>
                  <Archive size={16} strokeWidth={2} aria-hidden="true" />
                  {m.archive}
                </button>
              )}
            </div>
          ) : null}
        </footer>
      ) : null}
      {isEditable ? <AnnouncementFormDialog dialogRef={editDialogRef} organizationId={organizationId} announcement={announcement} onSaved={() => undefined} /> : null}
    </article>
  )
}

function DetailSkeleton() {
  const m = useMessages(announcementDetailMessages)
  return (
    <div className="grid flex-1 content-start gap-4 px-5 py-5" aria-busy="true" aria-label={m.loading}>
      <span className="h-6 w-2/3 animate-pulse rounded bg-mist" aria-hidden="true" />
      <span className="h-4 w-1/2 animate-pulse rounded bg-mist" aria-hidden="true" />
      <span className="h-24 w-full animate-pulse rounded-2xl bg-mist" aria-hidden="true" />
    </div>
  )
}

/** What the detail side shows before an announcement is picked */
export function NoAnnouncementSelected() {
  const m = useMessages(announcementDetailMessages)
  return (
    <div className="grid flex-1 place-content-center justify-items-center gap-2 px-5 py-16 text-center text-ink-2">
      <Megaphone className="text-ink-3" size={26} strokeWidth={1.6} aria-hidden="true" />
      <p className="font-semibold text-ink">{m.pickAnAnnouncement}</p>
      <p>{m.chooseOneOnThe}</p>
    </div>
  )
}
