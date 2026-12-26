import type { AnnouncementStatus } from '@shigjetademy/shared/announcements'
import { localized } from '#/lib/i18n'

const CHIP_LABELS = localized({
  en: {
    DRAFT: 'Draft',
    SCHEDULED: 'Scheduled',
    PUBLISHED: 'Published',
    ARCHIVED: 'Archived',
  } satisfies Record<AnnouncementStatus, string>,
  sq: {
    DRAFT: "Draft",
    SCHEDULED: "I planifikuar",
    PUBLISHED: "I publikuar",
    ARCHIVED: "Arkivuar",
  },
})

interface AnnouncementStatusChipProps {
  status: AnnouncementStatus
}

/** Where a draft, scheduled or archived announcement is, for those who manage it */
export function AnnouncementStatusChip({ status }: AnnouncementStatusChipProps) {
  return <span className="flex-none rounded-full bg-mist px-2 py-0.5 text-[0.78rem] font-semibold text-ink-2">{CHIP_LABELS[status]}</span>
}
