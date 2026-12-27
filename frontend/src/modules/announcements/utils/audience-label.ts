import type { AnnouncementAudienceRole, AnnouncementSummary } from '@shigjetademy/shared/announcements'
import { localized } from '#/lib/i18n'

export const AUDIENCE_ROLE_LABELS = localized({
  en: {
    STUDENT: 'All students',
    GUARDIAN: 'All parents',
    LECTURER: 'All lecturers',
  } satisfies Record<AnnouncementAudienceRole, string>,
  sq: {
    STUDENT: "Të gjithë nxënësit",
    GUARDIAN: "Të gjithë prindërit",
    LECTURER: "Të gjithë ligjëruesit",
  },
})

const AUDIENCE_COPY = localized({
  en: {
    school: 'Whole school',
    role: 'A role',
    course: (name: string) => `Course: ${name}`,
    group: (name: string) => `Group: ${name}`,
    removed: 'removed',
  },
  sq: {
    school: 'Gjithë shkolla',
    role: 'Një rol',
    course: (name: string) => `Kursi: ${name}`,
    group: (name: string) => `Grupi: ${name}`,
    removed: 'i hequr',
  },
})

type AudienceFields = Pick<AnnouncementSummary, 'audience_kind' | 'audience_role' | 'course' | 'group'>

/** Who an announcement is for, in words: "Whole school", "All parents", "Course: Mathematics" or "Group: Group A" */
export const getAudienceLabel = ({ audience_kind: kind, audience_role: role, course, group }: AudienceFields) => {
  switch (kind) {
    case 'SCHOOL':
      return AUDIENCE_COPY.school
    case 'ROLE':
      return role ? AUDIENCE_ROLE_LABELS[role] : AUDIENCE_COPY.role
    case 'COURSE':
      return AUDIENCE_COPY.course(course?.name ?? AUDIENCE_COPY.removed)
    case 'GROUP':
      return AUDIENCE_COPY.group(group?.name ?? AUDIENCE_COPY.removed)
    default: {
      const unhandled: never = kind
      throw new Error(`Unhandled audience kind: ${String(unhandled)}`)
    }
  }
}
