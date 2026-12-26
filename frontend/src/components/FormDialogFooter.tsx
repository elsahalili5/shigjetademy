import { useMessages } from '#/lib/i18n'
import { formDialogFooterMessages } from './FormDialogFooter.messages'
interface FormDialogFooterProps {
  submitLabel: string
  isPending: boolean
  onCancel: () => void
}

/** A dialog form's Cancel and submit buttons; the submit button waits while saving */
export function FormDialogFooter({ submitLabel, isPending, onCancel }: FormDialogFooterProps) {
  const m = useMessages(formDialogFooterMessages)
  return (
    <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-rule px-6 py-4">
      <button type="button" className="button button--ghost min-h-11 px-4 text-base" onClick={onCancel}>
        {m.cancel}
      </button>
      <button type="submit" className="button button--primary min-h-11 px-5 text-base" disabled={isPending}>
        {isPending ? m.saving : submitLabel}
      </button>
    </footer>
  )
}
