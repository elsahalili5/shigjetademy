import { useRef, useState } from 'react'
import { Download, FileImage, FileText, Pencil, Trash2 } from 'lucide-react'
import { STUDENT_DOCUMENT_KIND_LABELS } from '@shigjetademy/shared/student-documents'
import type { StudentDocument } from '@shigjetademy/shared/student-documents'
import { ConfirmGroup } from '#/components/ConfirmGroup'
import { FormAlert } from '#/components/FormAlert'
import { getErrorMessage } from '#/lib/error-message'
import { formatFileSize } from '#/lib/file-size'
import { saveFile } from '#/lib/save-file'
import { useFormatDate } from '#/lib/use-format-date'
import type { useDocumentChanges } from '../hooks/use-document-changes'
import { DocumentEditDialog } from './document-edit-dialog'
import { ExpiryBadge } from './expiry-badge'
import { useMessages } from '#/lib/i18n'
import { documentItemMessages } from './document-item.messages'

const ICON_BUTTON_CLASS = 'grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-mist hover:text-ink disabled:opacity-40'

interface DocumentItemProps {
  document: StudentDocument
  changes: ReturnType<typeof useDocumentChanges>
}

/** One document: its type, file, note and expiry, who added it, and download; staff also edit and remove */
export function DocumentItem({ document, changes }: DocumentItemProps) {
  const m = useMessages(documentItemMessages)
  const formatDate = useFormatDate()
  const editRef = useRef<HTMLDialogElement>(null)
  const [isConfirmingRemove, setIsConfirmingRemove] = useState(false)
  const Icon = document.file_type.startsWith('image/') ? FileImage : FileText
  const addedBy = document.uploaded_by ? `${document.uploaded_by.first_name} ${document.uploaded_by.last_name}` : null
  const isDownloading = changes.download.isPending && changes.download.variables === document.id

  const handleDownload = () => changes.download.mutate(document.id, { onSuccess: (blob) => saveFile({ blob, fileName: document.file_name }) })

  const handleRemove = () => changes.remove.mutate(document.id, { onSettled: () => setIsConfirmingRemove(false) })

  return (
    <li className="grid gap-2 border-b border-rule px-5 py-4 last:border-b-0">
      <div className="flex items-start gap-3.5">
        <span className="grid size-10 flex-none place-items-center rounded-xl bg-green-wash text-green-deep" aria-hidden="true">
          <Icon size={19} strokeWidth={1.8} />
        </span>
        <div className="grid min-w-0 flex-1 gap-1">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-semibold">{STUDENT_DOCUMENT_KIND_LABELS[document.kind]}</span>
            <ExpiryBadge document={document} />
            {document.is_family_upload ? <span className="inline-flex rounded-full bg-green-wash px-2.5 py-0.5 text-[0.85rem] font-semibold text-green-deep">{m.fromFamily}</span> : null}
          </p>
          {document.note ? <p className="break-words">{document.note}</p> : null}
          <p className="text-[0.9rem] break-all text-ink-3">
            {document.file_name} · {formatFileSize(document.file_size)} · Added {formatDate(document.created_at)}
            {addedBy ? ` by ${addedBy}` : null}
          </p>
        </div>
        <div className="flex flex-none items-center gap-1">
          <button type="button" className={ICON_BUTTON_CLASS} aria-label={m.download(document.file_name)} disabled={isDownloading} onClick={handleDownload}>
            <Download size={17} aria-hidden="true" />
          </button>
          {document.can_edit ? (
            <>
              <button type="button" className={ICON_BUTTON_CLASS} aria-label={m.edit(document.file_name)} onClick={() => editRef.current?.showModal()}>
                <Pencil size={16} aria-hidden="true" />
              </button>
              <button type="button" className={ICON_BUTTON_CLASS} aria-label={m.remove(document.file_name)} disabled={changes.remove.isPending} onClick={() => setIsConfirmingRemove(true)}>
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>
      </div>
      {isConfirmingRemove ? (
        <div className="flex justify-end">
          <ConfirmGroup label={m.remove(document.file_name)} question={m.removeDocument} confirmLabel={m.remove2} onConfirm={handleRemove} onCancel={() => setIsConfirmingRemove(false)} />
        </div>
      ) : null}
      {changes.download.isError && changes.download.variables === document.id ? <FormAlert>{getErrorMessage(changes.download.error)}</FormAlert> : null}
      {/* Keyed by its details, so the form opens on what is saved now */}
      {document.can_edit ? <DocumentEditDialog key={`${document.kind}-${document.note}-${document.expires_on}`} dialogRef={editRef} document={document} update={changes.update} /> : null}
    </li>
  )
}
