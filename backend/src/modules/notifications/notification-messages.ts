import type { OrganizationStatus } from '@generated/prisma/enums.ts'

type SetMessageParams = {
  groupName: string
  title: string
}

type StudentMessageParams = {
  studentName: string
  title: string
}

type AnnouncementMessageParams = {
  title: string
  body: string
}

/** Announcement and message bodies are plain text; the bell shows the start of it on one line */
const EXCERPT_LENGTH = 140

const toExcerpt = (body: string) => {
  const text = body.replace(/\s+/g, ' ').trim()
  return text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH - 1).trimEnd()}…` : text
}

type InboxMessageParams = {
  senderName: string
  body: string
}

/** TRAINING_CENTRE becomes Training centre */
const toLabel = (value: string) => `${value.charAt(0)}${value.slice(1).toLowerCase().replaceAll('_', ' ')}`

type OrganizationRegisteredParams = {
  name: string
  type: string
  country: string
}

type OrganizationStatusParams = {
  name: string
  status: OrganizationStatus
}

type TrialEndingParams = {
  name: string
  trialEndsAt: Date
}

const STATUS_VERB = { ACTIVE: 'reactivated', SUSPENDED: 'suspended', DEACTIVATED: 'deactivated' } as const satisfies Record<OrganizationStatus, string>

export const notificationMessages = {
  organizationRegistered: ({ name, type, country }: OrganizationRegisteredParams) => ({ title: `New school registered: ${name}`, body: `${toLabel(type)}, ${country}.` }),
  organizationStatusChanged: ({ name, status }: OrganizationStatusParams) => ({ title: `School ${STATUS_VERB[status]}: ${name}`, body: `${name} was ${STATUS_VERB[status]}.` }),
  organizationTrialEnding: ({ name, trialEndsAt }: TrialEndingParams) => ({ title: `Trial ending soon: ${name}`, body: `The trial ends on ${trialEndsAt.toISOString().slice(0, 10)}.` }),

  announcement: ({ title, body }: AnnouncementMessageParams) => ({ title: `New announcement: ${title}`, body: toExcerpt(body) }),
  inboxMessage: ({ senderName, body }: InboxMessageParams) => ({ title: `New message from ${senderName}`, body: toExcerpt(body) }),
  assignmentSet: ({ groupName, title }: SetMessageParams) => ({ title: `New assignment: ${title}`, body: `Set for ${groupName}.` }),
  testSet: ({ groupName, title }: SetMessageParams) => ({ title: `New test: ${title}`, body: `Set for ${groupName}.` }),
  assignmentMarked: ({ studentName, title }: StudentMessageParams) => ({ title: `Marked: ${title}`, body: `${studentName}’s hand-in has a mark.` }),
  testResult: ({ studentName, title }: StudentMessageParams) => ({ title: `Result: ${title}`, body: `${studentName}’s test result is in.` }),
}
