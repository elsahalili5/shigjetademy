import { useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { CalendarPlus, Copy, ExternalLink } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { FormAlert } from '#/components/FormAlert'
import { FormDialog } from '#/components/FormDialog'
import { getErrorMessage } from '#/lib/error-message'
import { useCalendarFeed } from '../hooks/use-calendar-feed'
import { getFeedUrls } from '../utils/feed-urls'
import { useMessages } from '#/lib/i18n'
import { calendarFeedButtonMessages } from './calendar-feed-button.messages'

interface CalendarFeedButtonProps {
  organizationId: string
}

/** "Add to calendar": a private link that Google Calendar, Apple Calendar or Outlook subscribes to, so the member's lessons show up there and stay current */
export function CalendarFeedButton({ organizationId }: CalendarFeedButtonProps) {
  const m = useMessages(calendarFeedButtonMessages)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [isOpen, setIsOpen] = useState(false)

  const handleOpen = () => {
    setIsOpen(true)
    dialogRef.current?.showModal()
  }

  const handleClose = () => {
    dialogRef.current?.close()
    setIsOpen(false)
  }

  return (
    <>
      <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={handleOpen}>
        <CalendarPlus size={17} strokeWidth={2} aria-hidden="true" />
        {m.addToCalendar}
      </button>
      <FormDialog dialogRef={dialogRef} title={m.addToYourCalendar} subtitle={m.yourLessonsInGoogle} onClose={handleClose}>
        {isOpen ? <CalendarFeedContent organizationId={organizationId} onClose={handleClose} /> : null}
      </FormDialog>
    </>
  )
}

interface CalendarFeedContentProps {
  organizationId: string
  onClose: () => void
}

function CalendarFeedContent({ organizationId, onClose }: CalendarFeedContentProps) {
  const m = useMessages(calendarFeedButtonMessages)
  const feed = useCalendarFeed({ organizationId, isEnabled: true })
  const [isConfirmingReset, setIsConfirmingReset] = useState(false)
  const token = feed.link.data?.token ?? null

  const handleCreate = () => feed.reset.mutate()

  const handleReset = () => {
    feed.reset.mutate(undefined, {
      onSuccess: () => {
        setIsConfirmingReset(false)
        toast.success(m.newLinkReadyAdd)
      },
    })
  }

  if (feed.link.status === 'error') return <DialogBody footer={<CloseButton onClose={onClose} />}><FormAlert>{getErrorMessage(feed.link.error)}</FormAlert></DialogBody>
  if (feed.link.status === 'pending') return <DialogBody footer={<CloseButton onClose={onClose} />}><p className="text-ink-2">{m.loadingYourLink}</p></DialogBody>

  if (!token) {
    return (
      <DialogBody
        footer={
          <>
            <CloseButton onClose={onClose} />
            <button type="button" className="button button--primary min-h-11 px-4 text-base" onClick={handleCreate} disabled={feed.reset.isPending}>
              {feed.reset.isPending ? m.creating : m.createMyLink}
            </button>
          </>
        }
      >
        {feed.reset.isError ? <FormAlert>{getErrorMessage(feed.reset.error)}</FormAlert> : null}
        <p className="text-ink-2">{m.youGetAPrivate}</p>
      </DialogBody>
    )
  }

  const urls = getFeedUrls({ token, origin: window.location.origin })

  return (
    <DialogBody
      footer={
        isConfirmingReset ? (
          <>
            <span className="mr-auto text-[0.93rem] text-ink-2">{m.calendarsUsingTheOld}</span>
            <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={() => setIsConfirmingReset(false)}>
              {m.keepIt}
            </button>
            <button type="button" className="button button--primary min-h-11 px-4 text-base" onClick={handleReset} disabled={feed.reset.isPending}>
              {feed.reset.isPending ? m.resetting : m.resetLink}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="button button--ghost mr-auto min-h-11 px-4 text-base" onClick={() => setIsConfirmingReset(true)}>
              {m.resetLink}
            </button>
            <CloseButton onClose={onClose} />
          </>
        )
      }
    >
      {feed.reset.isError ? <FormAlert>{getErrorMessage(feed.reset.error)}</FormAlert> : null}
      <FeedLinkField url={urls.feed} />
      <div className="flex flex-wrap gap-2.5">
        <a className="button button--ghost min-h-11 px-4 text-base" href={urls.google} target="_blank" rel="noreferrer">
          <ExternalLink size={17} strokeWidth={2} aria-hidden="true" />
          {m.addToGoogleCalendar}
        </a>
        <a className="button button--ghost min-h-11 px-4 text-base" href={urls.webcal}>
          <ExternalLink size={17} strokeWidth={2} aria-hidden="true" />
          {m.openInAppleCalendar}
        </a>
      </div>
      <ul className="grid list-disc gap-1.5 pl-5 text-[0.95rem] text-ink-2">
        <li>{m.onAPhoneOr}</li>
        <li>{m.googleCalendarChecksFor}</li>
        <li>{m.anyoneWithThisLink}</li>
      </ul>
    </DialogBody>
  )
}

interface DialogBodyProps {
  footer: ReactNode
  children: ReactNode
}

function DialogBody({ footer, children }: DialogBodyProps) {
  return (
    <>
      <div className="grid gap-5 overflow-y-auto px-6 py-5">{children}</div>
      <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-rule px-6 py-4">{footer}</footer>
    </>
  )
}

interface CloseButtonProps {
  onClose: () => void
}

function CloseButton({ onClose }: CloseButtonProps) {
  const m = useMessages(calendarFeedButtonMessages)
  return (
    <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={onClose}>
      {m.close}
    </button>
  )
}

interface FeedLinkFieldProps {
  url: string
}

function FeedLinkField({ url }: FeedLinkFieldProps) {
  const m = useMessages(calendarFeedButtonMessages)
  const inputId = useId()

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      toast.success(m.linkCopied)
    } catch {
      toast.error(m.couldnTCopySelect)
    }
  }

  return (
    <div className="grid gap-1.5">
      <label htmlFor={inputId} className="font-semibold">
        {m.yourCalendarLink}
      </label>
      <div className="flex gap-2">
        <input id={inputId} className="min-h-11 min-w-0 flex-1 rounded-[10px] border border-rule-strong bg-mist px-3 text-[0.93rem]" value={url} readOnly onFocus={(event) => event.target.select()} />
        <button type="button" className="button button--primary min-h-11 flex-none px-4 text-base" onClick={() => void handleCopy()}>
          <Copy size={17} strokeWidth={2} aria-hidden="true" />
          {m.copy}
        </button>
      </div>
    </div>
  )
}
