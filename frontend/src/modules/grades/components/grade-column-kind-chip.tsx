import { FileQuestion, NotebookPen } from 'lucide-react'
import type { GradeColumnKind } from '@shigjetademy/shared/grades'
import { localized } from '#/lib/i18n'

const KIND_CHIP = {
  ASSIGNMENT: { icon: NotebookPen, className: 'bg-green-wash text-green-deep' },
  TEST: { icon: FileQuestion, className: 'bg-kraft-wash text-kraft-ink' },
} as const satisfies Record<GradeColumnKind, unknown>

const KIND_LABELS = localized({
  en: { ASSIGNMENT: 'Assignment', TEST: 'Test' } satisfies Record<GradeColumnKind, string>,
  sq: { ASSIGNMENT: 'Detyrë', TEST: 'Test' },
})

interface GradeColumnKindChipProps {
  kind: GradeColumnKind
}

/** Whether a gradebook column is an assignment or a test, with the same icon as its page in the sidebar */
export function GradeColumnKindChip({ kind }: GradeColumnKindChipProps) {
  const { icon: Icon, className } = KIND_CHIP[kind]
  const label = KIND_LABELS[kind]
  return (
    <span className={`inline-flex flex-none items-center gap-1 rounded-full px-2 py-0.5 text-[0.75rem] font-semibold ${className}`}>
      <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
      {label}
    </span>
  )
}
