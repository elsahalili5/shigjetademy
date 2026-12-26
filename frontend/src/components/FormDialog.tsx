import { useId } from 'react'
import type { ReactNode, RefObject } from 'react'
import { X } from 'lucide-react'
import { useMessages } from '#/lib/i18n'
import { formDialogMessages } from './FormDialog.messages'

const SIZE_CLASSES = { default: 'w-[min(100%-32px,600px)]', wide: 'w-[min(100%-32px,860px)]' } as const

interface FormDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>
  /** Wide for reading long content, like a student's answers */
  size?: keyof typeof SIZE_CLASSES
  title: string
  subtitle: string
  onClose: () => void
  children: ReactNode
}

/** A native modal dialog with a title, a line under it and a close button; opened with dialogRef.current.showModal() */
export function FormDialog({ dialogRef, size = 'default', title, subtitle, onClose, children }: FormDialogProps) {
  const m = useMessages(formDialogMessages)
  const titleId = useId()
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className={`m-auto max-h-[min(92svh,820px)] ${SIZE_CLASSES[size]} overflow-hidden rounded-panel bg-white p-0 text-ink shadow-card backdrop:bg-navy/50 backdrop:backdrop-blur-[2px]`}
    >
      <div className="flex max-h-[inherit] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-rule px-6 pt-6 pb-4">
          <div>
            <h2 id={titleId} className="text-[1.45rem] font-[680] tracking-[-0.02em]">
              {title}
            </h2>
            <p className="mt-1 text-[0.95rem] text-ink-2">{subtitle}</p>
          </div>
          <button type="button" className="grid size-10 flex-none place-items-center rounded-full text-ink-3 hover:bg-mist hover:text-ink" onClick={onClose} aria-label={m.close}>
            <X size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
