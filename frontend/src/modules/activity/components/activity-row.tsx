import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { Archive, ArchiveRestore, Award, ArrowRightLeft, BadgeCheck, Ban, Building2, CalendarClock, CalendarCog, CalendarX2, ClipboardPen, CalendarPlus, CalendarRange, CalendarX, CirclePause, CirclePlay, CircleX, Crown, DoorClosed, DoorOpen, KeyRound, Layers, Link2, Lock, LockOpen, Mail, MailCheck, MailX, MapPin, MapPinOff, MapPinPen, Network, Power, PowerOff, Send, Settings, SlidersHorizontal, SquarePen, Trash2, TreePalm, Undo2, Unlink, UserMinus, UserPen, UserPlus, UserRoundCheck, UserRoundMinus, UserRoundPen, UserRoundPlus, UserRoundX, UsersRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ActivityAction, ActivityEntry, ActivityUser } from '@shigjetademy/shared/activity'
import { useLocale } from '#/lib/i18n'
import { useFormatDateTime } from '#/lib/use-format-date'
import { ACTIVITY_ACTION_LABELS } from '../utils/labels'

const ACTION_ICONS = {
  ORGANIZATION_SUSPENDED: CirclePause,
  ORGANIZATION_REACTIVATED: CirclePlay,
  ORGANIZATION_SECTOR_CHANGED: Building2,
  CERTIFICATE_ISSUED: Award,
  PASSWORD_CHANGED: KeyRound,
  ACCOUNT_LOCKED: Lock,
  MEMBER_UPDATED: UserPen,
  MEMBER_REMOVED: UserMinus,
  ORGANIZATION_PROFILE_UPDATED: Building2,
  LOCATION_CREATED: MapPin,
  LOCATION_UPDATED: MapPinPen,
  LOCATION_REMOVED: MapPinOff,
  ROOM_CREATED: DoorOpen,
  ROOM_UPDATED: SquarePen,
  ROOM_REMOVED: DoorClosed,
  DEPARTMENT_CREATED: Network,
  DEPARTMENT_UPDATED: SquarePen,
  DEPARTMENT_REMOVED: Trash2,
  ACADEMIC_YEAR_CREATED: CalendarPlus,
  ACADEMIC_YEAR_UPDATED: CalendarCog,
  ACADEMIC_YEAR_REMOVED: CalendarX,
  ACADEMIC_TERM_CREATED: CalendarRange,
  ACADEMIC_TERM_UPDATED: CalendarCog,
  ACADEMIC_TERM_REMOVED: CalendarX,
  ACADEMIC_HOLIDAY_CREATED: TreePalm,
  ACADEMIC_HOLIDAY_UPDATED: CalendarCog,
  ACADEMIC_HOLIDAY_REMOVED: CalendarX,
  ORGANIZATION_SETTINGS_UPDATED: Settings,
  OWNERSHIP_TRANSFERRED: Crown,
  ORGANIZATION_DEACTIVATED_BY_OWNER: PowerOff,
  ORGANIZATION_REACTIVATED_BY_OWNER: Power,
  STUDENT_ADDED: UserPlus,
  STUDENT_UPDATED: UserPen,
  STUDENT_ARCHIVED: Archive,
  STUDENT_RESTORED: ArchiveRestore,
  LECTURER_ADDED: UserPlus,
  LECTURER_UPDATED: UserPen,
  LECTURER_ARCHIVED: Archive,
  LECTURER_RESTORED: ArchiveRestore,
  COURSE_ADDED: Layers,
  COURSE_UPDATED: SquarePen,
  COURSE_ARCHIVED: Archive,
  COURSE_RESTORED: ArchiveRestore,
  GROUP_ADDED: UsersRound,
  GROUP_UPDATED: SquarePen,
  GROUP_ARCHIVED: Archive,
  GROUP_RESTORED: ArchiveRestore,
  GROUP_SUBSTITUTION_ADDED: UserRoundCheck,
  GROUP_SUBSTITUTION_UPDATED: UserRoundPen,
  GROUP_SUBSTITUTION_CANCELLED: UserRoundX,
  GROUP_STUDENT_ENROLLED: UserRoundPlus,
  GROUP_STUDENT_WITHDRAWN: UserRoundMinus,
  GROUP_STUDENT_MOVED: ArrowRightLeft,
  ATTENDANCE_CORRECTED: ClipboardPen,
  LESSON_RESCHEDULED: CalendarClock,
  LESSON_RESCHEDULE_CANCELLED: CalendarX2,
  INVITATION_SENT: Mail,
  INVITATION_RESENT: Send,
  INVITATION_REVOKED: MailX,
  INVITATION_ACCEPTED: MailCheck,
  PLATFORM_SETTINGS_UPDATED: SlidersHorizontal,
  OWNER_MESSAGED: Mail,
  GUARDIAN_ADDED: UserPlus,
  GUARDIAN_UPDATED: UserPen,
  GUARDIAN_LINKED: Link2,
  GUARDIAN_UNLINKED: Unlink,
  INVOICE_PAID: BadgeCheck,
  PAYMENT_FAILED: CircleX,
  INVOICE_VOIDED: Ban,
  PAYMENT_REFUNDED: Undo2,
  STUDENT_ACCESS_SUSPENDED: Lock,
  STUDENT_ACCESS_RESTORED: LockOpen,
} as const satisfies Record<ActivityAction, LucideIcon>

type FullNameParams = {
  user: ActivityUser | null
  fallback: string
}

const fullName = ({ user, fallback }: FullNameParams) => (user ? `${user.first_name} ${user.last_name}` : fallback)

const DELETED_ACTOR = 'A deleted user'
const DELETED_TARGET = 'a deleted user'
// The service always stores the name for these actions; this only covers a null column
const UNNAMED_SUBJECT = 'with no name'
const UNNAMED_EMAIL = 'someone'
const UNNAMED_ATTENDANCE_STUDENT = 'a student'
const UNNAMED_LESSON = 'a lesson'
const UNNAMED_INVOICE = 'an invoice'

interface ActivityRowProps {
  entry: ActivityEntry
  /** The platform admin opens a client from its name; an owner reads their own organization's name as text */
  shouldLinkOrganization: boolean
}

export function ActivityRow({ entry, shouldLinkOrganization }: ActivityRowProps) {
  const locale = useLocale()
  const formatDateTime = useFormatDateTime()
  const Icon = ACTION_ICONS[entry.action]
  return (
    <li className="flex items-center gap-3 border-b border-rule py-3">
      <span className="grid size-10 flex-none place-items-center rounded-[10px] bg-kraft-wash text-kraft-ink" aria-hidden="true">
        <Icon size={18} strokeWidth={1.9} />
      </span>
      <p className="min-w-0 flex-1 text-ink">
        {locale === 'sq' ? <ActivitySummarySq entry={entry} shouldLinkOrganization={shouldLinkOrganization} /> : <ActivitySentence entry={entry} shouldLinkOrganization={shouldLinkOrganization} />}
      </p>
      <time className="tabular text-[0.95rem] whitespace-nowrap text-ink-2" dateTime={entry.created_at}>
        {formatDateTime(entry.created_at)}
      </time>
    </li>
  )
}

/** The Albanian entry: who, what in the action's own words, about which name, and where; English keeps the full sentences below */
function ActivitySummarySq({ entry, shouldLinkOrganization }: ActivityRowProps) {
  const actor = entry.actor ? `${entry.actor.first_name} ${entry.actor.last_name}` : 'Një përdorues i fshirë'
  const subject = entry.subject_name ?? (entry.target_user ? `${entry.target_user.first_name} ${entry.target_user.last_name}` : null)
  return (
    <>
      <strong className="font-semibold">{actor}</strong> · {ACTIVITY_ACTION_LABELS[entry.action]}
      {subject ? `: ${subject}` : ''}
      {entry.organization ? (
        <>
          {' · '}
          <OrganizationName organization={entry.organization} shouldLink={shouldLinkOrganization} />
        </>
      ) : null}
    </>
  )
}

/** "Platform Admin suspended Oxford Academy" */
function ActivitySentence({ entry, shouldLinkOrganization }: ActivityRowProps) {
  const organization = <OrganizationName organization={entry.organization} shouldLink={shouldLinkOrganization} />
  // The platform admin reads every client's entries, so sentences about a named subject say which client; an owner's own feed doesn't
  const subjectOrganization = shouldLinkOrganization ? organization : null
  switch (entry.action) {
    case 'ORGANIZATION_SUSPENDED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} suspended {organization}
        </>
      )
    case 'ORGANIZATION_REACTIVATED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} reactivated {organization}
        </>
      )
    case 'ORGANIZATION_SECTOR_CHANGED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} made {organization} {entry.subject_name === 'Public' ? 'public' : 'private'}
        </>
      )
    case 'CERTIFICATE_ISSUED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} issued a certificate{entry.subject_name ? ` to ${entry.subject_name}` : ''}
        </>
      )
    case 'PASSWORD_CHANGED':
      return <>{fullName({ user: entry.actor, fallback: DELETED_ACTOR })} changed their password</>
    case 'ACCOUNT_LOCKED':
      return <>{fullName({ user: entry.target_user, fallback: DELETED_ACTOR })}’s account was locked after too many failed logins</>
    case 'MEMBER_UPDATED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} changed {fullName({ user: entry.target_user, fallback: DELETED_TARGET })}’s name and access
        </>
      )
    case 'MEMBER_REMOVED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} removed {fullName({ user: entry.target_user, fallback: DELETED_TARGET })} from {organization}
        </>
      )
    case 'ORGANIZATION_PROFILE_UPDATED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} updated the profile of {organization}
        </>
      )
    case 'LOCATION_CREATED':
      return <SubjectSentence entry={entry} verb="added" noun="location" organization={subjectOrganization} />
    case 'LOCATION_UPDATED':
      return <SubjectSentence entry={entry} verb="changed" noun="location" organization={subjectOrganization} />
    case 'LOCATION_REMOVED':
      return <SubjectSentence entry={entry} verb="removed" noun="location" organization={subjectOrganization} />
    case 'ROOM_CREATED':
      return <SubjectSentence entry={entry} verb="added" noun="room" organization={subjectOrganization} />
    case 'ROOM_UPDATED':
      return <SubjectSentence entry={entry} verb="changed" noun="room" organization={subjectOrganization} />
    case 'ROOM_REMOVED':
      return <SubjectSentence entry={entry} verb="removed" noun="room" organization={subjectOrganization} />
    case 'DEPARTMENT_CREATED':
      return <SubjectSentence entry={entry} verb="added" noun="department" organization={subjectOrganization} />
    case 'DEPARTMENT_UPDATED':
      return <SubjectSentence entry={entry} verb="changed" noun="department" organization={subjectOrganization} />
    case 'DEPARTMENT_REMOVED':
      return <SubjectSentence entry={entry} verb="removed" noun="department" organization={subjectOrganization} />
    case 'ACADEMIC_YEAR_CREATED':
      return <SubjectSentence entry={entry} verb="added" noun="school year" organization={subjectOrganization} />
    case 'ACADEMIC_YEAR_UPDATED':
      return <SubjectSentence entry={entry} verb="changed" noun="school year" organization={subjectOrganization} />
    case 'ACADEMIC_YEAR_REMOVED':
      return <SubjectSentence entry={entry} verb="removed" noun="school year" organization={subjectOrganization} />
    case 'ACADEMIC_TERM_CREATED':
      return <SubjectSentence entry={entry} verb="added" noun="term" organization={subjectOrganization} />
    case 'ACADEMIC_TERM_UPDATED':
      return <SubjectSentence entry={entry} verb="changed" noun="term" organization={subjectOrganization} />
    case 'ACADEMIC_TERM_REMOVED':
      return <SubjectSentence entry={entry} verb="removed" noun="term" organization={subjectOrganization} />
    case 'ACADEMIC_HOLIDAY_CREATED':
      return <SubjectSentence entry={entry} verb="added" noun="holiday" organization={subjectOrganization} />
    case 'ACADEMIC_HOLIDAY_UPDATED':
      return <SubjectSentence entry={entry} verb="changed" noun="holiday" organization={subjectOrganization} />
    case 'ACADEMIC_HOLIDAY_REMOVED':
      return <SubjectSentence entry={entry} verb="removed" noun="holiday" organization={subjectOrganization} />
    case 'ORGANIZATION_SETTINGS_UPDATED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} updated the settings of {organization}
        </>
      )
    case 'OWNERSHIP_TRANSFERRED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} made {fullName({ user: entry.target_user, fallback: DELETED_TARGET })} the owner of {organization}
        </>
      )
    case 'ORGANIZATION_DEACTIVATED_BY_OWNER':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} deactivated {organization}
        </>
      )
    case 'ORGANIZATION_REACTIVATED_BY_OWNER':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} reactivated {organization}
        </>
      )
    case 'STUDENT_ADDED':
      return <SubjectSentence entry={entry} verb="added" noun="student" organization={subjectOrganization} />
    case 'STUDENT_UPDATED':
      return <SubjectSentence entry={entry} verb="changed" noun="student" organization={subjectOrganization} />
    case 'STUDENT_ARCHIVED':
      return <SubjectSentence entry={entry} verb="archived" noun="student" organization={subjectOrganization} />
    case 'STUDENT_RESTORED':
      return <SubjectSentence entry={entry} verb="restored" noun="student" organization={subjectOrganization} />
    case 'LECTURER_ADDED':
      return <SubjectSentence entry={entry} verb="added" noun="lecturer" organization={subjectOrganization} />
    case 'LECTURER_UPDATED':
      return <SubjectSentence entry={entry} verb="changed" noun="lecturer" organization={subjectOrganization} />
    case 'LECTURER_ARCHIVED':
      return <SubjectSentence entry={entry} verb="archived" noun="lecturer" organization={subjectOrganization} />
    case 'LECTURER_RESTORED':
      return <SubjectSentence entry={entry} verb="restored" noun="lecturer" organization={subjectOrganization} />
    case 'COURSE_ADDED':
      return <SubjectSentence entry={entry} verb="added" noun="course" organization={subjectOrganization} />
    case 'COURSE_UPDATED':
      return <SubjectSentence entry={entry} verb="changed" noun="course" organization={subjectOrganization} />
    case 'COURSE_ARCHIVED':
      return <SubjectSentence entry={entry} verb="archived" noun="course" organization={subjectOrganization} />
    case 'COURSE_RESTORED':
      return <SubjectSentence entry={entry} verb="restored" noun="course" organization={subjectOrganization} />
    case 'GROUP_ADDED':
      return <SubjectSentence entry={entry} verb="added" noun="group" organization={subjectOrganization} />
    case 'GROUP_UPDATED':
      return <SubjectSentence entry={entry} verb="changed" noun="group" organization={subjectOrganization} />
    case 'GROUP_ARCHIVED':
      return <SubjectSentence entry={entry} verb="archived" noun="group" organization={subjectOrganization} />
    case 'GROUP_RESTORED':
      return <SubjectSentence entry={entry} verb="restored" noun="group" organization={subjectOrganization} />
    case 'GROUP_SUBSTITUTION_ADDED':
      return <SubstitutionSentence entry={entry} verb="added" organization={subjectOrganization} />
    case 'GROUP_SUBSTITUTION_UPDATED':
      return <SubstitutionSentence entry={entry} verb="changed" organization={subjectOrganization} />
    case 'GROUP_SUBSTITUTION_CANCELLED':
      return <SubstitutionSentence entry={entry} verb="cancelled" organization={subjectOrganization} />
    case 'GROUP_STUDENT_ENROLLED':
      return <GroupStudentSentence entry={entry} verb="enrolled" organization={subjectOrganization} />
    case 'GROUP_STUDENT_WITHDRAWN':
      return <GroupStudentSentence entry={entry} verb="withdrew" organization={subjectOrganization} />
    case 'GROUP_STUDENT_MOVED':
      return <GroupStudentSentence entry={entry} verb="moved" organization={subjectOrganization} />
    case 'ATTENDANCE_CORRECTED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} corrected the attendance of {entry.subject_name ?? UNNAMED_ATTENDANCE_STUDENT}
          {subjectOrganization ? <> at {subjectOrganization}</> : null}
        </>
      )
    case 'LESSON_RESCHEDULED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} rescheduled {entry.subject_name ?? UNNAMED_LESSON}
          {subjectOrganization ? <> at {subjectOrganization}</> : null}
        </>
      )
    case 'LESSON_RESCHEDULE_CANCELLED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} cancelled the reschedule of {entry.subject_name ?? UNNAMED_LESSON}
          {subjectOrganization ? <> at {subjectOrganization}</> : null}
        </>
      )
    case 'INVITATION_SENT':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} invited {entry.subject_name ?? UNNAMED_EMAIL}
          {subjectOrganization ? <> to {subjectOrganization}</> : null}
        </>
      )
    case 'INVITATION_RESENT':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} resent the invitation to {entry.subject_name ?? UNNAMED_EMAIL}
          {subjectOrganization ? <> at {subjectOrganization}</> : null}
        </>
      )
    case 'INVITATION_REVOKED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} withdrew the invitation to {entry.subject_name ?? UNNAMED_EMAIL}
          {subjectOrganization ? <> at {subjectOrganization}</> : null}
        </>
      )
    case 'INVITATION_ACCEPTED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} accepted the invitation and joined {organization}
        </>
      )
    case 'PLATFORM_SETTINGS_UPDATED':
      return <>{fullName({ user: entry.actor, fallback: DELETED_ACTOR })} updated the platform settings</>
    case 'OWNER_MESSAGED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} wrote to the owner of {organization}
          {entry.subject_name ? `: ${entry.subject_name}` : ''}
        </>
      )
    case 'GUARDIAN_ADDED':
      return <SubjectSentence entry={entry} verb="added" noun="guardian" organization={subjectOrganization} />
    case 'GUARDIAN_UPDATED':
      return <SubjectSentence entry={entry} verb="changed" noun="guardian" organization={subjectOrganization} />
    case 'GUARDIAN_LINKED':
      return <GuardianLinkSentence entry={entry} verb="linked" organization={subjectOrganization} />
    case 'GUARDIAN_UNLINKED':
      return <GuardianLinkSentence entry={entry} verb="unlinked" organization={subjectOrganization} />
    case 'INVOICE_PAID':
      return (
        <>
          {entry.actor ? `${fullName({ user: entry.actor, fallback: DELETED_ACTOR })} paid` : 'Paid:'} {entry.subject_name ?? UNNAMED_INVOICE}
          {subjectOrganization ? <> at {subjectOrganization}</> : null}
        </>
      )
    case 'PAYMENT_FAILED':
      return (
        <>
          A payment {entry.actor ? `by ${fullName({ user: entry.actor, fallback: DELETED_TARGET })} ` : ''}failed for {entry.subject_name ?? UNNAMED_INVOICE}
          {subjectOrganization ? <> at {subjectOrganization}</> : null}
        </>
      )
    case 'INVOICE_VOIDED':
      return (
        <>
          {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} voided the invoice {entry.subject_name ?? UNNAMED_INVOICE}
          {subjectOrganization ? <> at {subjectOrganization}</> : null}
        </>
      )
    case 'PAYMENT_REFUNDED':
      return (
        <>
          {entry.actor ? `${fullName({ user: entry.actor, fallback: DELETED_ACTOR })} refunded` : 'Refunded in the payment provider:'} {entry.subject_name ?? UNNAMED_INVOICE}
          {subjectOrganization ? <> at {subjectOrganization}</> : null}
        </>
      )
    case 'STUDENT_ACCESS_SUSPENDED':
      return (
        <>
          {entry.subject_name ?? UNNAMED_ATTENDANCE_STUDENT}’s access was suspended for a payment overdue more than 30 days
          {subjectOrganization ? <> at {subjectOrganization}</> : null}
        </>
      )
    case 'STUDENT_ACCESS_RESTORED':
      return (
        <>
          {entry.subject_name ?? UNNAMED_ATTENDANCE_STUDENT}’s access was restored {entry.actor ? `by ${fullName({ user: entry.actor, fallback: DELETED_TARGET })}` : 'after payment'}
          {subjectOrganization ? <> at {subjectOrganization}</> : null}
        </>
      )
    default: {
      const unknown: never = entry.action
      throw new Error(`Unknown activity action: ${String(unknown)}`)
    }
  }
}

interface SubjectSentenceProps {
  entry: ActivityEntry
  verb: 'added' | 'changed' | 'removed' | 'archived' | 'restored'
  noun: 'location' | 'room' | 'department' | 'school year' | 'term' | 'holiday' | 'student' | 'lecturer' | 'course' | 'group' | 'guardian'
  organization: ReactNode
}

/** "Elsa Halili added the location Main campus", plus "at Oxford Academy" when the organization is given */
function SubjectSentence({ entry, verb, noun, organization }: SubjectSentenceProps) {
  return (
    <>
      {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} {verb} the {noun} {entry.subject_name ?? UNNAMED_SUBJECT}
      {organization ? <> at {organization}</> : null}
    </>
  )
}

interface SubstitutionSentenceProps {
  entry: ActivityEntry
  verb: 'added' | 'changed' | 'cancelled'
  organization: ReactNode
}

/** "Elsa Halili added a substitution on the group Group A", plus "at Oxford Academy" when the organization is given */
function SubstitutionSentence({ entry, verb, organization }: SubstitutionSentenceProps) {
  return (
    <>
      {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} {verb} a substitution on the group {entry.subject_name ?? UNNAMED_SUBJECT}
      {organization ? <> at {organization}</> : null}
    </>
  )
}

interface GroupStudentSentenceProps {
  entry: ActivityEntry
  verb: 'enrolled' | 'withdrew' | 'moved'
  organization: ReactNode
}

// The service always stores the student and groups; this only covers a null column
const UNNAMED_GROUP_STUDENT = {
  enrolled: 'a student in a group',
  withdrew: 'a student from a group',
  moved: 'a student between groups',
} as const satisfies Record<GroupStudentSentenceProps['verb'], string>

/** "Elsa Halili moved Arta Gashi from Group A to Group B", with the names stored when it happened, plus "at Oxford Academy" when the organization is given */
function GroupStudentSentence({ entry, verb, organization }: GroupStudentSentenceProps) {
  return (
    <>
      {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} {verb} {entry.subject_name ?? UNNAMED_GROUP_STUDENT[verb]}
      {organization ? <> at {organization}</> : null}
    </>
  )
}

interface GuardianLinkSentenceProps {
  entry: ActivityEntry
  verb: 'linked' | 'unlinked'
  organization: ReactNode
}

// The service always stores the guardian and student; this only covers a null column
const UNNAMED_GUARDIAN_LINK = {
  linked: 'a guardian to a student',
  unlinked: 'a guardian from a student',
} as const satisfies Record<GuardianLinkSentenceProps['verb'], string>

/** "Elsa Halili linked Drita Gashi to Arta Gashi", with the names stored when it happened, plus "at Oxford Academy" when the organization is given */
function GuardianLinkSentence({ entry, verb, organization }: GuardianLinkSentenceProps) {
  return (
    <>
      {fullName({ user: entry.actor, fallback: DELETED_ACTOR })} {verb} {entry.subject_name ?? UNNAMED_GUARDIAN_LINK[verb]}
      {organization ? <> at {organization}</> : null}
    </>
  )
}

interface OrganizationNameProps {
  organization: ActivityEntry['organization']
  shouldLink: boolean
}

function OrganizationName({ organization, shouldLink }: OrganizationNameProps) {
  if (!organization) return <>a deleted client</>
  if (!shouldLink) return <>{organization.name}</>
  return (
    <Link
      to="/dashboard/clients/$organizationId"
      params={{ organizationId: organization.id }}
      className="font-semibold text-ink no-underline hover:underline"
    >
      {organization.name}
    </Link>
  )
}

export function ActivityRowSkeleton() {
  return (
    <li className="flex items-center gap-3 border-b border-rule py-3" aria-hidden="true">
      <span className="size-10 flex-none animate-pulse rounded-[10px] bg-mist" />
      <span className="h-3.5 w-72 max-w-full flex-1 animate-pulse rounded bg-mist" />
      <span className="h-3.5 w-28 animate-pulse rounded bg-mist" />
    </li>
  )
}
