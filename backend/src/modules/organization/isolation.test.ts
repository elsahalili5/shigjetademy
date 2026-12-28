import request from 'supertest'
import type { Router } from 'express'
import { beforeEach, describe, expect, it } from 'vitest'
import { app } from '../../app.ts'
import { prisma } from '@lib/prisma.ts'
import { createOrganization, createUser, loginAs } from '../../../test/factories.ts'

type HttpMethod = 'get' | 'post' | 'put' | 'patch' | 'delete'

/** The ids of organization B's records, filled into each endpoint's path */
type TargetIds = {
  organizationId: string
  membershipId: string
  locationId: string
  roomId: string
  departmentId: string
  yearId: string
  termId: string
  holidayId: string
  studentId: string
  lecturerId: string
  courseId: string
  groupId: string
  substitutionId: string
  enrolmentId: string
  rescheduleId: string
  invitationId: string
  guardianId: string
  conversationId: string
  messageId: string
  announcementId: string
  topicId: string
  replyId: string
  materialId: string
  assignmentId: string
  submissionId: string
  invoiceId: string
  expenseId: string
  testId: string
  notificationId: string
}

type ScopedEndpoint = {
  method: HttpMethod
  /** The route as registered on its router */
  route: string
  body?: object
}

const PROFILE = { name: 'Taken over', type: 'School', country: 'XK', currency: 'EUR' } as const
const LOCATION = { name: 'Taken over', address: '', city: '', phone: '', is_main: true } as const
const ROOM = { name: 'Taken over', capacity: null } as const
const SETTINGS = { time_zone: 'America/New_York', week_start: 'SUNDAY', date_format: 'MONTH_DAY_YEAR', student_messaging_enabled: true, absence_alerts_enabled: true } as const
const YEAR = { name: 'Taken over', start_date: '2030-09-01', end_date: '2031-06-30', is_current: true } as const
const TERM = { name: 'Taken over', start_date: '2026-09-01', end_date: '2026-12-20' } as const
const HOLIDAY = { name: 'Taken over', start_date: '2026-12-24', end_date: '2026-12-24' } as const
const STUDENT = { first_name: 'Taken', last_name: 'Over', date_of_birth: '', enrolled_on: '2026-09-01', student_number: 'STU-0001', notes: '' } as const
const LECTURER = {
  first_name: 'Taken',
  last_name: 'Over',
  email: '',
  phone: '',
  subjects: ['Mathematics'],
  employment_type: 'FULL_TIME',
  started_on: '',
  notes: '',
  department_id: null,
  location_ids: [],
} as const
// A well-formed id, so the sweep passes validation and reaches the organization checks
const COURSE = { name: 'Taken over', code: '', description: '', level: 'B2', department_id: '00000000-0000-4000-8000-000000000004' } as const

const SCHEDULE = [{ weekday: 'MONDAY', start_time: '17:00', end_time: '18:30' }]

/** A group body with the given organization's own ids, which tests swap one at a time */
const groupBody = (ids: TargetIds) => ({ course_id: ids.courseId, name: 'Taken over', academic_year_id: ids.yearId, academic_term_id: null, room_id: null, capacity: null, lecturer_id: null, lecturer_effective_from: null, schedule: SCHEDULE })

// Well-formed ids, so the sweep passes validation and reaches the organization checks
const SUBSTITUTION = { lecturer_id: '00000000-0000-4000-8000-000000000003', start_date: '2027-10-01', end_date: '2027-10-02', note: '' } as const

const ENROLMENT = { student_id: '00000000-0000-4000-8000-000000000005' } as const

const MOVE = { group_id: '00000000-0000-4000-8000-000000000006' } as const

// A Wednesday in the seeded group's school year, when it meets and has a register, and that session's start
const LESSON_DATE = '2027-11-10'
const LESSON_START = '17:00'

const MARK = { status: 'PRESENT' } as const

const TOPIC = { topic: 'Taken over' } as const

const COVERED = { covered: 'Taken over' } as const

// A Wednesday session of the seeded group, moved to the Friday; well-formed, so the sweep reaches the organization checks
const RESCHEDULE = { original_date: '2027-11-24', original_start_time: '17:00', new_date: '2027-11-26', new_start_time: '17:00', new_end_time: '18:30', reason: '' } as const

const GUARDIAN = { first_name: 'Taken', last_name: 'Over', email: 'intruder@family.test', phone: '', relationship: 'MOTHER' } as const

// Well-formed ids, so the sweep passes validation and reaches the organization checks
const NEW_CONVERSATION = { recipient_membership_id: '00000000-0000-4000-8000-000000000007', body: 'Taken over' } as const

const MESSAGE = { body: 'Taken over' } as const

const DISCUSSION_REPLY = { body: 'Taken over' } as const
const DISCUSSION_TOPIC = { title: 'Taken over', body: 'Taken over' } as const
const ANNOUNCEMENT = { title: 'Taken over', body: 'Taken over', audience_kind: 'SCHOOL', publish_mode: 'NOW' } as const
const MATERIAL_DETAILS = { title: 'Taken over', description: '', section: '' } as const
// A well-formed course id, so the sweep passes validation and reaches the organization checks
const MATERIAL_LINK = { kind: 'LINK', title: 'Taken over', description: '', section: '', url: 'https://example.com', space_kind: 'COURSE', space_id: '00000000-0000-4000-8000-000000000005' } as const

const ASSIGNMENT_DETAILS = { title: 'Taken over', instructions: 'Taken over', due_at: '2027-11-20T16:00:00.000Z', max_points: '' } as const
// A well-formed group id, so the sweep passes validation and reaches the organization checks
const ASSIGNMENT = { ...ASSIGNMENT_DETAILS, group_id: '00000000-0000-4000-8000-000000000006' } as const

const HAND_IN = { text: 'Taken over' } as const

const TEST_DETAILS = { title: 'Taken over', description: '', held_at: '2027-11-20T09:00:00.000Z', max_points: 10 } as const
// A well-formed group id, so the sweep passes validation and reaches the organization checks
const TEST = { ...TEST_DETAILS, group_id: '00000000-0000-4000-8000-000000000006' } as const

const TEST_QUESTIONS = { questions: [{ kind: 'WRITTEN', prompt: 'Taken over', points: 1, options: [] }] } as const

const TEST_ANSWER = { selected_option_ids: [], text: 'Taken over' } as const

// A well-formed question id, so the sweep passes validation and reaches the organization checks
const SWEEP_QUESTION_ID = '00000000-0000-4000-8000-000000000008'

const STUDENT_DOCUMENT = { kind: 'ID', note: '', expires_on: '' } as const

// A well-formed document id; no organization has it, so a document route answers 404 or refuses the role first
const SWEEP_DOCUMENT_ID = '00000000-0000-4000-8000-00000000000a'

const GROUP = { course_id: '00000000-0000-4000-8000-000000000001', name: 'Taken over', academic_year_id: '00000000-0000-4000-8000-000000000002', academic_term_id: null, room_id: null, capacity: null, lecturer_id: null, lecturer_effective_from: null, schedule: SCHEDULE } as const

// One line per organization-scoped endpoint; the coverage test below fails when a route is missing here
const SCOPED_ENDPOINTS: ScopedEndpoint[] = [
  { method: 'get', route: '/:organizationId' },
  { method: 'patch', route: '/:organizationId/status', body: { status: 'SUSPENDED' } },
  { method: 'patch', route: '/:organizationId/sector', body: { sector: 'PUBLIC' } },
  { method: 'post', route: '/:organizationId/owner-message', body: { subject: 'Hello', message: 'Taken over' } },
  { method: 'get', route: '/:organizationId/members' },
  { method: 'patch', route: '/:organizationId/members/:membershipId', body: { permissions: ['MANAGE_STUDENTS'] } },
  { method: 'delete', route: '/:organizationId/members/:membershipId' },
  { method: 'get', route: '/:organizationId/invitations' },
  { method: 'post', route: '/:organizationId/invitations', body: { email: 'intruder@oxford.test', permissions: ['MANAGE_STUDENTS'] } },
  { method: 'post', route: '/:organizationId/invitations/:invitationId/resend' },
  { method: 'post', route: '/:organizationId/invitations/:invitationId/link' },
  { method: 'delete', route: '/:organizationId/invitations/:invitationId' },
  { method: 'get', route: '/:organizationId/overview' },
  { method: 'get', route: '/:organizationId/profile' },
  { method: 'put', route: '/:organizationId/profile', body: PROFILE },
  { method: 'get', route: '/:organizationId/locations' },
  { method: 'post', route: '/:organizationId/locations', body: LOCATION },
  { method: 'put', route: '/:organizationId/locations/:locationId', body: LOCATION },
  { method: 'delete', route: '/:organizationId/locations/:locationId' },
  { method: 'get', route: '/:organizationId/rooms' },
  { method: 'get', route: '/:organizationId/locations/:locationId/rooms' },
  { method: 'post', route: '/:organizationId/locations/:locationId/rooms', body: ROOM },
  { method: 'put', route: '/:organizationId/locations/:locationId/rooms/:roomId', body: ROOM },
  { method: 'delete', route: '/:organizationId/locations/:locationId/rooms/:roomId' },
  { method: 'get', route: '/:organizationId/schedule' },
  { method: 'get', route: '/:organizationId/departments' },
  { method: 'post', route: '/:organizationId/departments', body: { name: 'Taken over', description: '', location_id: null } },
  { method: 'put', route: '/:organizationId/departments/:departmentId', body: { name: 'Taken over', description: '', location_id: null } },
  { method: 'delete', route: '/:organizationId/departments/:departmentId' },
  { method: 'get', route: '/:organizationId/academic-periods/years' },
  { method: 'post', route: '/:organizationId/academic-periods/years', body: YEAR },
  { method: 'put', route: '/:organizationId/academic-periods/years/:yearId', body: YEAR },
  { method: 'delete', route: '/:organizationId/academic-periods/years/:yearId' },
  { method: 'post', route: '/:organizationId/academic-periods/years/:yearId/terms', body: TERM },
  { method: 'put', route: '/:organizationId/academic-periods/years/:yearId/terms/:termId', body: TERM },
  { method: 'delete', route: '/:organizationId/academic-periods/years/:yearId/terms/:termId' },
  { method: 'post', route: '/:organizationId/academic-periods/years/:yearId/holidays', body: HOLIDAY },
  { method: 'put', route: '/:organizationId/academic-periods/years/:yearId/holidays/:holidayId', body: HOLIDAY },
  { method: 'delete', route: '/:organizationId/academic-periods/years/:yearId/holidays/:holidayId' },
  { method: 'get', route: '/:organizationId/settings' },
  { method: 'put', route: '/:organizationId/settings', body: SETTINGS },
  { method: 'post', route: '/:organizationId/settings/transfer-ownership', body: { membership_id: '00000000-0000-4000-8000-000000000000', password: 'password123' } },
  { method: 'post', route: '/:organizationId/settings/deactivate', body: { confirm_name: 'Yllka Kindergarten', password: 'password123' } },
  { method: 'post', route: '/:organizationId/settings/reactivate', body: { password: 'password123' } },
  { method: 'get', route: '/:organizationId/students' },
  { method: 'get', route: '/:organizationId/students/groups' },
  { method: 'post', route: '/:organizationId/students', body: STUDENT },
  { method: 'post', route: '/:organizationId/students/import', body: { rows: [{ first_name: 'Arta', last_name: 'Gashi' }], dry_run: false } },
  { method: 'get', route: '/:organizationId/students/:studentId' },
  { method: 'put', route: '/:organizationId/students/:studentId', body: STUDENT },
  { method: 'post', route: '/:organizationId/students/:studentId/archive' },
  { method: 'post', route: '/:organizationId/students/:studentId/restore' },
  { method: 'post', route: '/:organizationId/students/:studentId/invitation', body: { email: 'intruder@oxford.test' } },
  { method: 'get', route: '/:organizationId/students/:studentId/guardians' },
  { method: 'post', route: '/:organizationId/students/:studentId/guardians', body: GUARDIAN },
  { method: 'put', route: '/:organizationId/students/:studentId/guardians/:guardianId', body: GUARDIAN },
  { method: 'delete', route: '/:organizationId/students/:studentId/guardians/:guardianId' },
  { method: 'post', route: '/:organizationId/students/:studentId/invitation/resend' },
  { method: 'delete', route: '/:organizationId/students/:studentId/invitation' },
  { method: 'post', route: '/:organizationId/guardians/:guardianId/invitation' },
  { method: 'post', route: '/:organizationId/guardians/:guardianId/invitation/resend' },
  { method: 'delete', route: '/:organizationId/guardians/:guardianId/invitation' },
  { method: 'get', route: '/:organizationId/me/student' },
  { method: 'get', route: '/:organizationId/me/student/attendance' },
  { method: 'get', route: '/:organizationId/invoices' },
  { method: 'post', route: '/:organizationId/invoices/:invoiceId/void' },
  { method: 'post', route: '/:organizationId/invoices/:invoiceId/refund' },
  { method: 'get', route: '/:organizationId/payments/overdue-students' },
  { method: 'get', route: '/:organizationId/payments/credits' },
  { method: 'post', route: '/:organizationId/students/:studentId/credit/refund' },
  { method: 'get', route: '/:organizationId/financial-records' },
  { method: 'get', route: '/:organizationId/financial-records/export' },
  { method: 'post', route: '/:organizationId/financial-records/expenses' },
  { method: 'put', route: '/:organizationId/financial-records/expenses/:expenseId' },
  { method: 'post', route: '/:organizationId/financial-records/expenses/:expenseId/void' },
  { method: 'get', route: '/:organizationId/payments/summary' },
  { method: 'get', route: '/:organizationId/payments/transactions' },
  { method: 'get', route: '/:organizationId/me/invoices' },
  { method: 'post', route: '/:organizationId/me/invoices/:invoiceId/checkout' },
  { method: 'get', route: '/:organizationId/me/access' },
  { method: 'get', route: '/:organizationId/me/credit' },
  { method: 'get', route: '/:organizationId/me/children/:studentId/credit' },
  { method: 'get', route: '/:organizationId/me/children/:studentId/invoices' },
  { method: 'get', route: '/:organizationId/me/children/:studentId/access' },
  { method: 'get', route: '/:organizationId/me/children/:studentId/report-card' },
  { method: 'post', route: '/:organizationId/me/children/:studentId/invoices/:invoiceId/checkout' },
  { method: 'get', route: '/:organizationId/me/lecturer' },
  { method: 'get', route: '/:organizationId/me/teaching/performance' },
  { method: 'get', route: '/:organizationId/me/documents' },
  { method: 'post', route: '/:organizationId/me/documents', body: STUDENT_DOCUMENT },
  { method: 'get', route: '/:organizationId/me/documents/:documentId/download' },
  { method: 'get', route: '/:organizationId/me/children/:studentId/documents' },
  { method: 'post', route: '/:organizationId/me/children/:studentId/documents', body: STUDENT_DOCUMENT },
  { method: 'get', route: '/:organizationId/me/children/:studentId/documents/:documentId/download' },
  { method: 'get', route: '/:organizationId/students/:studentId/documents' },
  { method: 'post', route: '/:organizationId/students/:studentId/documents', body: STUDENT_DOCUMENT },
  { method: 'put', route: '/:organizationId/students/:studentId/documents/:documentId', body: STUDENT_DOCUMENT },
  { method: 'delete', route: '/:organizationId/students/:studentId/documents/:documentId' },
  { method: 'get', route: '/:organizationId/students/:studentId/documents/:documentId/download' },
  { method: 'get', route: '/:organizationId/me/children' },
  { method: 'get', route: '/:organizationId/me/children/:studentId' },
  { method: 'get', route: '/:organizationId/me/children/:studentId/notes' },
  { method: 'get', route: '/:organizationId/me/children/:studentId/grades' },
  { method: 'get', route: '/:organizationId/me/children/:studentId/assignments' },
  { method: 'get', route: '/:organizationId/me/children/:studentId/assignments/:assignmentId/download' },
  { method: 'put', route: '/:organizationId/me/children/:studentId/assignments/:assignmentId/submission' },
  { method: 'get', route: '/:organizationId/me/children/:studentId/assignments/:assignmentId/submissions/:submissionId/download' },
  { method: 'get', route: '/:organizationId/me/children/:studentId/tests' },
  { method: 'get', route: '/:organizationId/me/children/:studentId/materials/spaces' },
  { method: 'get', route: '/:organizationId/me/children/:studentId/materials' },
  { method: 'get', route: '/:organizationId/me/children/:studentId/materials/:materialId/download' },
  { method: 'get', route: '/:organizationId/me/notes' },
  { method: 'get', route: '/:organizationId/lecturers' },
  { method: 'post', route: '/:organizationId/lecturers', body: LECTURER },
  { method: 'get', route: '/:organizationId/lecturers/subjects' },
  { method: 'get', route: '/:organizationId/lecturers/:lecturerId' },
  { method: 'get', route: '/:organizationId/lecturers/:lecturerId/performance' },
  { method: 'put', route: '/:organizationId/lecturers/:lecturerId', body: LECTURER },
  { method: 'post', route: '/:organizationId/lecturers/:lecturerId/archive' },
  { method: 'post', route: '/:organizationId/lecturers/:lecturerId/restore' },
  { method: 'post', route: '/:organizationId/lecturers/:lecturerId/invitation', body: { email: 'intruder@oxford.test' } },
  { method: 'post', route: '/:organizationId/lecturers/:lecturerId/invitation/resend' },
  { method: 'delete', route: '/:organizationId/lecturers/:lecturerId/invitation' },
  { method: 'get', route: '/:organizationId/courses' },
  { method: 'post', route: '/:organizationId/courses', body: COURSE },
  { method: 'get', route: '/:organizationId/courses/options' },
  { method: 'get', route: '/:organizationId/courses/:courseId' },
  { method: 'put', route: '/:organizationId/courses/:courseId', body: COURSE },
  { method: 'post', route: '/:organizationId/courses/:courseId/archive' },
  { method: 'post', route: '/:organizationId/courses/:courseId/restore' },
  { method: 'get', route: '/:organizationId/groups' },
  { method: 'get', route: '/:organizationId/groups/lecturer-options' },
  { method: 'get', route: '/:organizationId/groups/student-options' },
  { method: 'post', route: '/:organizationId/groups', body: GROUP },
  { method: 'get', route: '/:organizationId/groups/:groupId' },
  { method: 'put', route: '/:organizationId/groups/:groupId', body: GROUP },
  { method: 'get', route: '/:organizationId/groups/:groupId/lecturers' },
  { method: 'post', route: '/:organizationId/groups/:groupId/substitutions', body: SUBSTITUTION },
  { method: 'put', route: '/:organizationId/groups/:groupId/substitutions/:substitutionId', body: SUBSTITUTION },
  { method: 'post', route: '/:organizationId/groups/:groupId/substitutions/:substitutionId/cancel' },
  { method: 'get', route: '/:organizationId/groups/:groupId/enrolments' },
  { method: 'post', route: '/:organizationId/groups/:groupId/enrolments', body: ENROLMENT },
  { method: 'post', route: '/:organizationId/groups/:groupId/enrolments/:enrolmentId/withdraw' },
  { method: 'get', route: '/:organizationId/groups/:groupId/enrolments/:enrolmentId/credit' },
  { method: 'post', route: '/:organizationId/groups/:groupId/enrolments/:enrolmentId/move', body: MOVE },
  { method: 'get', route: '/:organizationId/groups/:groupId/reschedules' },
  { method: 'post', route: '/:organizationId/groups/:groupId/reschedules', body: RESCHEDULE },
  { method: 'post', route: '/:organizationId/groups/:groupId/reschedules/:rescheduleId/cancel' },
  { method: 'post', route: '/:organizationId/groups/:groupId/archive' },
  { method: 'post', route: '/:organizationId/groups/:groupId/restore' },
  { method: 'get', route: '/:organizationId/attendance/groups' },
  { method: 'get', route: '/:organizationId/attendance/history' },
  { method: 'get', route: '/:organizationId/attendance/groups/:groupId/:date/:startTime' },
  { method: 'put', route: '/:organizationId/attendance/groups/:groupId/:date/:startTime/students/:studentId', body: MARK },
  { method: 'put', route: '/:organizationId/attendance/groups/:groupId/:date/:startTime/mark-all-present' },
  { method: 'get', route: '/:organizationId/lesson-plans/sessions' },
  { method: 'get', route: '/:organizationId/lesson-plans/schedule' },
  { method: 'get', route: '/:organizationId/groups/:groupId/lesson-plans' },
  { method: 'get', route: '/:organizationId/groups/:groupId/lesson-plans/:date/:startTime' },
  { method: 'put', route: '/:organizationId/groups/:groupId/lesson-plans/:date/:startTime/topic', body: TOPIC },
  { method: 'put', route: '/:organizationId/groups/:groupId/lesson-plans/:date/:startTime/covered', body: COVERED },
  { method: 'get', route: '/:organizationId/my-students' },
  { method: 'get', route: '/:organizationId/my-students/:studentId' },
  { method: 'get', route: '/:organizationId/parent-notes/groups' },
  { method: 'get', route: '/:organizationId/parent-notes/conversations' },
  { method: 'get', route: '/:organizationId/parent-notes/students/:studentId' },
  { method: 'post', route: '/:organizationId/parent-notes/students/:studentId', body: { body: 'Taken over' } },
  { method: 'get', route: '/:organizationId/inbox/contacts' },
  { method: 'get', route: '/:organizationId/inbox/unread-count' },
  { method: 'get', route: '/:organizationId/inbox/conversations' },
  { method: 'post', route: '/:organizationId/inbox/conversations', body: NEW_CONVERSATION },
  { method: 'get', route: '/:organizationId/inbox/conversations/:conversationId' },
  { method: 'post', route: '/:organizationId/inbox/conversations/:conversationId/messages', body: MESSAGE },
  { method: 'put', route: '/:organizationId/inbox/conversations/:conversationId/messages/:messageId', body: MESSAGE },
  { method: 'post', route: '/:organizationId/inbox/conversations/:conversationId/messages/:messageId/remove' },
  { method: 'get', route: '/:organizationId/announcements' },
  { method: 'get', route: '/:organizationId/announcements/unread-count' },
  { method: 'get', route: '/:organizationId/announcements/audiences' },
  { method: 'post', route: '/:organizationId/announcements', body: ANNOUNCEMENT },
  { method: 'get', route: '/:organizationId/announcements/:announcementId' },
  { method: 'put', route: '/:organizationId/announcements/:announcementId', body: ANNOUNCEMENT },
  { method: 'post', route: '/:organizationId/announcements/:announcementId/archive' },
  { method: 'get', route: '/:organizationId/notifications' },
  { method: 'get', route: '/:organizationId/notifications/unread-count' },
  { method: 'patch', route: '/:organizationId/notifications/read-all' },
  { method: 'patch', route: '/:organizationId/notifications/:notificationId/read' },
  { method: 'get', route: '/:organizationId/discussions' },
  { method: 'get', route: '/:organizationId/discussions/unread-count' },
  { method: 'get', route: '/:organizationId/discussions/spaces' },
  { method: 'post', route: '/:organizationId/discussions', body: { ...DISCUSSION_TOPIC, space_kind: 'COURSE', space_id: '00000000-0000-4000-8000-000000000005' } },
  { method: 'get', route: '/:organizationId/discussions/:topicId' },
  { method: 'put', route: '/:organizationId/discussions/:topicId', body: DISCUSSION_TOPIC },
  { method: 'post', route: '/:organizationId/discussions/:topicId/remove' },
  { method: 'put', route: '/:organizationId/discussions/:topicId/pin', body: { is_pinned: true } },
  { method: 'put', route: '/:organizationId/discussions/:topicId/lock', body: { is_locked: true } },
  { method: 'post', route: '/:organizationId/discussions/:topicId/replies', body: DISCUSSION_REPLY },
  { method: 'put', route: '/:organizationId/discussions/:topicId/replies/:replyId', body: DISCUSSION_REPLY },
  { method: 'post', route: '/:organizationId/discussions/:topicId/replies/:replyId/remove' },
  { method: 'get', route: '/:organizationId/materials' },
  { method: 'get', route: '/:organizationId/materials/spaces' },
  { method: 'post', route: '/:organizationId/materials', body: MATERIAL_LINK },
  { method: 'post', route: '/:organizationId/materials/files' },
  { method: 'get', route: '/:organizationId/materials/:materialId/download' },
  { method: 'put', route: '/:organizationId/materials/:materialId', body: MATERIAL_DETAILS },
  { method: 'delete', route: '/:organizationId/materials/:materialId' },
  { method: 'get', route: '/:organizationId/assignments/groups' },
  { method: 'get', route: '/:organizationId/assignments/mine' },
  { method: 'get', route: '/:organizationId/assignments' },
  { method: 'post', route: '/:organizationId/assignments', body: ASSIGNMENT },
  { method: 'get', route: '/:organizationId/assignments/:assignmentId' },
  { method: 'put', route: '/:organizationId/assignments/:assignmentId', body: ASSIGNMENT_DETAILS },
  { method: 'delete', route: '/:organizationId/assignments/:assignmentId' },
  { method: 'get', route: '/:organizationId/assignments/:assignmentId/download' },
  { method: 'put', route: '/:organizationId/assignments/:assignmentId/submission', body: HAND_IN },
  { method: 'get', route: '/:organizationId/assignments/:assignmentId/submissions/:submissionId/download' },
  { method: 'put', route: '/:organizationId/assignments/:assignmentId/submissions/:submissionId/mark', body: { points: null, feedback: 'Taken over' } },
  { method: 'get', route: '/:organizationId/grades/groups' },
  { method: 'get', route: '/:organizationId/grades/mine' },
  { method: 'get', route: '/:organizationId/grades' },
  { method: 'get', route: '/:organizationId/grades/overview' },
  { method: 'get', route: '/:organizationId/grades/overview/groups/:groupId' },
  { method: 'get', route: '/:organizationId/grades/students/:studentId/report' },
  { method: 'get', route: '/:organizationId/grades/students/:studentId/report-card' },
  { method: 'get', route: '/:organizationId/grades/students/:studentId/certificates' },
  { method: 'get', route: '/:organizationId/grades/students/:studentId/certificates/:groupId' },
  { method: 'post', route: '/:organizationId/grades/students/:studentId/certificates/:groupId/issue' },
  { method: 'get', route: '/:organizationId/me/certificates' },
  { method: 'get', route: '/:organizationId/me/children/:studentId/certificates' },
  { method: 'get', route: '/:organizationId/me/report-card' },
  { method: 'get', route: '/:organizationId/me/calendar-feed' },
  { method: 'post', route: '/:organizationId/me/calendar-feed' },
  { method: 'get', route: '/:organizationId/tests/groups' },
  { method: 'get', route: '/:organizationId/tests/mine' },
  { method: 'get', route: '/:organizationId/tests' },
  { method: 'post', route: '/:organizationId/tests', body: TEST },
  { method: 'get', route: '/:organizationId/tests/:testId' },
  { method: 'put', route: '/:organizationId/tests/:testId', body: TEST_DETAILS },
  { method: 'put', route: '/:organizationId/tests/:testId/results', body: { results: [] } },
  { method: 'delete', route: '/:organizationId/tests/:testId' },
  { method: 'get', route: '/:organizationId/tests/:testId/questions' },
  { method: 'put', route: '/:organizationId/tests/:testId/questions', body: TEST_QUESTIONS },
  { method: 'get', route: '/:organizationId/tests/:testId/attempt' },
  { method: 'post', route: '/:organizationId/tests/:testId/attempt' },
  { method: 'put', route: '/:organizationId/tests/:testId/attempt/answers/:questionId', body: TEST_ANSWER },
  { method: 'post', route: '/:organizationId/tests/:testId/attempt/submit' },
  { method: 'get', route: '/:organizationId/tests/:testId/attempts/:studentId' },
  { method: 'put', route: '/:organizationId/tests/:testId/attempts/:studentId/marks', body: { marks: [] } },
  { method: 'post', route: '/:organizationId/tests/:testId/release' },
]

type ToPathParams = {
  route: string
  ids: TargetIds
}

const toPath = ({ route, ids }: ToPathParams) =>
  `/api/organizations${route
    .replace(':organizationId', ids.organizationId)
    .replace(':membershipId', ids.membershipId)
    .replace(':locationId', ids.locationId)
    .replace(':roomId', ids.roomId)
    .replace(':departmentId', ids.departmentId)
    .replace(':yearId', ids.yearId)
    .replace(':termId', ids.termId)
    .replace(':holidayId', ids.holidayId)
    .replace(':studentId', ids.studentId)
    .replace(':lecturerId', ids.lecturerId)
    .replace(':courseId', ids.courseId)
    .replace(':groupId', ids.groupId)
    .replace(':substitutionId', ids.substitutionId)
    .replace(':enrolmentId', ids.enrolmentId)
    .replace(':rescheduleId', ids.rescheduleId)
    .replace(':invitationId', ids.invitationId)
    .replace(':guardianId', ids.guardianId)
    .replace(':conversationId', ids.conversationId)
    .replace(':messageId', ids.messageId)
    .replace(':announcementId', ids.announcementId)
    .replace(':topicId', ids.topicId)
    .replace(':replyId', ids.replyId)
    .replace(':materialId', ids.materialId)
    .replace(':assignmentId', ids.assignmentId)
    .replace(':submissionId', ids.submissionId)
    .replace(':invoiceId', ids.invoiceId)
    .replace(':expenseId', ids.expenseId)
    .replace(':testId', ids.testId)
    .replace(':questionId', SWEEP_QUESTION_ID)
    .replace(':documentId', SWEEP_DOCUMENT_ID)
    .replace(':notificationId', ids.notificationId)
    .replace(':date', LESSON_DATE)
    .replace(':startTime', LESSON_START)}`

type SendParams = ScopedEndpoint & {
  ids: TargetIds
  auth: string
}

const send = ({ method, route, body, ids, auth }: SendParams) => {
  const call = request(app)[method](toPath({ route, ids })).set('Authorization', auth)
  return body ? call.send(body) : call
}

const isRouter = (handle: unknown): handle is Router => typeof handle === 'function' && 'stack' in handle && Array.isArray(handle.stack)

/** Every route with an organization in its path, on every router mounted in the app, as "METHOD /path" */
const registeredScopedRoutes = () =>
  app.router.stack.flatMap((mounted) =>
    (isRouter(mounted.handle) ? mounted.handle.stack : []).flatMap((layer) => {
      const route = layer.route
      if (!route?.path.includes(':organizationId')) return []
      return [...new Set(route.stack.map((routeLayer) => routeLayer.method))].map((method) => `${method.toUpperCase()} ${route.path}`)
    }),
  )

type SeedOrganizationParams = {
  name: string
  slug: string
}

/** An organization with an owner, a school admin, a location, a department, a school year with a term and a holiday, a student with an open login invitation, a lecturer with an open login invitation, a private conversation between the owner and the admin, a course with a group that has a lecturer, a Wednesday meeting, a substitution, the student enrolled and marked present on LESSON_DATE, the next Wednesday's session moved to the Thursday, a link shared with the group, and an open admin invitation */
const seedOrganization = async ({ name, slug }: SeedOrganizationParams) => {
  const owner = await createUser({ email: `owner@${slug}.test` })
  const admin = await createUser({ email: `admin@${slug}.test` })
  const organization = await createOrganization({ name, ownerId: owner.id, members: [{ userId: admin.id, role: 'ADMIN' }] })
  const adminMembership = await prisma.membership.findFirstOrThrow({ where: { organization_id: organization.id, user_id: admin.id } })
  const location = await prisma.location.create({ data: { organization_id: organization.id, name: `${name} campus`, is_main: true } })
  const department = await prisma.department.create({ data: { organization_id: organization.id, name: `${name} languages`, location_id: location.id } })
  const year = await prisma.academicYear.create({
    data: { organization_id: organization.id, name: `${name} 2026–27`, start_date: new Date('2026-09-01'), end_date: new Date('2027-06-30'), is_current: true },
  })
  const term = await prisma.academicTerm.create({ data: { academic_year_id: year.id, name: `${name} autumn term`, start_date: new Date('2026-09-01'), end_date: new Date('2027-01-31') } })
  const holiday = await prisma.academicHoliday.create({ data: { academic_year_id: year.id, name: `${name} winter break`, start_date: new Date('2026-12-24'), end_date: new Date('2027-01-06') } })
  const student = await prisma.student.create({ data: { organization_id: organization.id, first_name: name, last_name: 'Student', student_number: 'STU-0001' } })
  const lecturer = await prisma.lecturer.create({
    data: {
      organization_id: organization.id,
      first_name: name,
      last_name: 'Lecturer',
      subjects: [`${name} subject`],
      employment_type: 'FULL_TIME',
      department_id: department.id,
      locations: { create: [{ location_id: location.id }] },
    },
  })
  const course = await prisma.course.create({ data: { organization_id: organization.id, name: `${name} course`, level: 'B2', department_id: department.id } })
  const room = await prisma.room.create({ data: { location_id: location.id, name: `${name} room` } })
  // In a year of its own, so the current year stays free to delete
  const groupYear = await prisma.academicYear.create({ data: { organization_id: organization.id, name: `${name} 2027–28`, start_date: new Date('2027-09-01'), end_date: new Date('2028-06-30') } })
  const group = await prisma.group.create({ data: { organization_id: organization.id, course_id: course.id, name: `${name} group`, academic_year_id: groupYear.id, room_id: room.id } })
  await prisma.groupMeeting.create({ data: { group_id: group.id, weekday: 'WEDNESDAY', start_time: new Date('1970-01-01T17:00:00.000Z'), end_time: new Date('1970-01-01T18:30:00.000Z') } })
  await prisma.groupLecturerAssignment.create({ data: { group_id: group.id, lecturer_id: lecturer.id, start_date: new Date('2027-09-01') } })
  const substitute = await prisma.lecturer.create({ data: { organization_id: organization.id, first_name: name, last_name: 'Substitute', employment_type: 'PART_TIME' } })
  const substitution = await prisma.groupSubstitution.create({ data: { group_id: group.id, lecturer_id: substitute.id, start_date: new Date('2027-11-01'), end_date: new Date('2027-11-03') } })
  const enrolment = await prisma.groupEnrolment.create({ data: { group_id: group.id, student_id: student.id, enrolled_on: new Date('2027-09-01') } })
  const reschedule = await prisma.lessonReschedule.create({
    data: { group_id: group.id, original_date: new Date('2027-11-17'), original_start_time: new Date('1970-01-01T17:00:00.000Z'), new_date: new Date('2027-11-18'), new_start_time: new Date('1970-01-01T17:00:00.000Z'), new_end_time: new Date('1970-01-01T18:30:00.000Z'), created_by_id: owner.id },
  })
  await prisma.attendanceRecord.create({ data: { group_id: group.id, student_id: student.id, date: new Date(LESSON_DATE), start_time: new Date(`1970-01-01T${LESSON_START}:00.000Z`), status: 'PRESENT', marked_by_id: owner.id } })
  const guardian = await prisma.guardian.create({ data: { organization_id: organization.id, first_name: name, last_name: 'Guardian', email: `guardian@${slug}.test`, students: { create: [{ student_id: student.id, relationship: 'MOTHER' }] } } })
  const invitation = await prisma.invitation.create({
    data: { organization_id: organization.id, email: `invited@${slug}.test`, role: 'ADMIN', token_hash: slug, invited_by_id: owner.id, expires_at: new Date(Date.now() + 86_400_000) },
  })
  await prisma.invitation.create({
    data: {
      organization_id: organization.id,
      email: `student@${slug}.test`,
      role: 'STUDENT',
      student_id: student.id,
      token_hash: `${slug}-student`,
      invited_by_id: owner.id,
      expires_at: new Date(Date.now() + 86_400_000),
    },
  })
  await prisma.invitation.create({
    data: {
      organization_id: organization.id,
      email: `lecturer@${slug}.test`,
      role: 'LECTURER',
      lecturer_id: lecturer.id,
      token_hash: `${slug}-lecturer`,
      invited_by_id: owner.id,
      expires_at: new Date(Date.now() + 86_400_000),
    },
  })
  const ownerMembership = await prisma.membership.findFirstOrThrow({ where: { organization_id: organization.id, user_id: owner.id } })
  const conversation = await prisma.conversation.create({
    data: {
      organization_id: organization.id,
      pair_key: [ownerMembership.id, adminMembership.id].sort().join(':'),
      participants: { create: [{ membership_id: ownerMembership.id }, { membership_id: adminMembership.id }] },
      messages: { create: { sender_membership_id: ownerMembership.id, body: `${name} private note` } },
    },
    select: { id: true, messages: { select: { id: true } } },
  })
  const announcement = await prisma.announcement.create({
    data: { organization_id: organization.id, author_membership_id: ownerMembership.id, title: `${name} notice`, body: `${name} notice`, audience_kind: 'SCHOOL', status: 'PUBLISHED', publish_at: new Date('2026-11-01T09:00:00.000Z') },
  })
  const topic = await prisma.discussionTopic.create({
    data: { organization_id: organization.id, author_membership_id: ownerMembership.id, space_kind: 'GROUP', group_id: group.id, title: `${name} topic`, body: `${name} topic` },
  })
  const reply = await prisma.discussionReply.create({ data: { topic_id: topic.id, organization_id: organization.id, author_membership_id: ownerMembership.id, body: `${name} reply` } })
  const material = await prisma.material.create({
    data: { organization_id: organization.id, author_membership_id: ownerMembership.id, space_kind: 'GROUP', group_id: group.id, kind: 'LINK', title: `${name} reading`, url: 'https://example.com/reading' },
  })
  const assignment = await prisma.assignment.create({
    data: { organization_id: organization.id, author_membership_id: ownerMembership.id, group_id: group.id, title: `${name} homework`, instructions: `${name} homework`, due_at: new Date('2027-11-20T16:00:00.000Z') },
  })
  const submission = await prisma.assignmentSubmission.create({
    data: { organization_id: organization.id, assignment_id: assignment.id, student_id: student.id, text: `${name} answers`, file_key: `${slug}-answers`, file_name: 'answers.txt', file_type: 'text/plain', file_size: 7, submitted_at: new Date('2027-11-19T16:00:00.000Z') },
  })
  const test = await prisma.test.create({
    data: { organization_id: organization.id, author_membership_id: ownerMembership.id, group_id: group.id, title: `${name} unit test`, held_at: new Date('2027-11-20T09:00:00.000Z'), max_points: 20 },
  })
  const notification = await prisma.notification.create({
    data: { organization_id: organization.id, membership_id: ownerMembership.id, type: 'ANNOUNCEMENT', title: `${name} notice`, body: `${name} notice`, link: '/announcements', source_id: announcement.id },
  })
  await prisma.testResult.create({ data: { organization_id: organization.id, test_id: test.id, student_id: student.id, points: 15, recorded_at: new Date('2027-11-21T09:00:00.000Z') } })
  const plan = await prisma.coursePaymentPlan.create({ data: { course_id: course.id, version: 1, payment_type: 'ONE_TIME', amount_minor: 10_000, currency: 'EUR' } })
  const invoice = await prisma.invoice.create({
    data: {
      organization_id: organization.id,
      student_id: student.id,
      course_id: course.id,
      group_id: group.id,
      enrolment_id: enrolment.id,
      plan_id: plan.id,
      period_key: 'once:isolation',
      description: `${name} course fee`,
      amount_minor: 10_000,
      currency: 'EUR',
      due_date: new Date('2027-11-20'),
      terms: { payment_type: 'ONE_TIME', amount_minor: 10_000, currency: 'EUR' },
    },
  })
  const expense = await prisma.expense.create({ data: { organization_id: organization.id, incurred_on: new Date('2026-11-05'), category: 'RENT', description: `${name} rent`, amount_minor: 10_000, currency: 'EUR' } })
  return { organizationId: organization.id, membershipId: adminMembership.id, locationId: location.id, roomId: room.id, departmentId: department.id, yearId: year.id, termId: term.id, holidayId: holiday.id, studentId: student.id, lecturerId: lecturer.id, courseId: course.id, groupId: group.id, substitutionId: substitution.id, enrolmentId: enrolment.id, rescheduleId: reschedule.id, invitationId: invitation.id, guardianId: guardian.id, conversationId: conversation.id, messageId: conversation.messages[0].id, announcementId: announcement.id, topicId: topic.id, replyId: reply.id, materialId: material.id, assignmentId: assignment.id, submissionId: submission.id, invoiceId: invoice.id, expenseId: expense.id, testId: test.id, notificationId: notification.id }
}

let oxford: TargetIds
let yllka: TargetIds
let oxfordOwnerAuth: string

/** What Yllka's owner sees of their organization, to prove nothing changed */
const yllkaAsItsOwnerSeesIt = async () => {
  const auth = await loginAs('owner@yllka.test')
  const read = async (route: string) => (await send({ method: 'get', route, ids: yllka, auth })).body.data
  return {
    profile: await read('/:organizationId/profile'),
    members: await read('/:organizationId/members'),
    invitations: await read('/:organizationId/invitations'),
    overview: await read('/:organizationId/overview'),
    locations: await read('/:organizationId/locations'),
    departments: await read('/:organizationId/departments'),
    academicYears: await read('/:organizationId/academic-periods/years'),
    settings: await read('/:organizationId/settings'),
    students: await read('/:organizationId/students'),
    archivedStudents: (await send({ method: 'get', route: '/:organizationId/students?status=ARCHIVED', ids: yllka, auth })).body.data,
    lecturers: await read('/:organizationId/lecturers'),
    archivedLecturers: (await send({ method: 'get', route: '/:organizationId/lecturers?status=ARCHIVED', ids: yllka, auth })).body.data,
    subjects: await read('/:organizationId/lecturers/subjects'),
    courses: await read('/:organizationId/courses'),
    archivedCourses: (await send({ method: 'get', route: '/:organizationId/courses?status=ARCHIVED', ids: yllka, auth })).body.data,
    courseOptions: await read('/:organizationId/courses/options'),
    course: await read('/:organizationId/courses/:courseId'),
    groups: await read('/:organizationId/groups'),
    groupLecturerOptions: await read('/:organizationId/groups/lecturer-options'),
    group: await read('/:organizationId/groups/:groupId'),
    groupLecturers: await read('/:organizationId/groups/:groupId/lecturers'),
    groupStudentOptions: await read('/:organizationId/groups/student-options'),
    groupEnrolments: await read('/:organizationId/groups/:groupId/enrolments'),
    groupReschedules: await read('/:organizationId/groups/:groupId/reschedules'),
    archivedGroups: (await send({ method: 'get', route: '/:organizationId/groups?status=ARCHIVED', ids: yllka, auth })).body.data,
    attendanceGroups: await read(`/:organizationId/attendance/groups?date=${LESSON_DATE}`),
    attendanceRegister: await read('/:organizationId/attendance/groups/:groupId/:date/:startTime'),
    lessonPlanSessions: await read(`/:organizationId/lesson-plans/sessions?date=${LESSON_DATE}`),
    groupLessonPlans: await read('/:organizationId/groups/:groupId/lesson-plans'),
    lessonPlan: await read('/:organizationId/groups/:groupId/lesson-plans/:date/:startTime'),
    myStudents: await read('/:organizationId/my-students'),
    myStudent: await read('/:organizationId/my-students/:studentId'),
    studentGuardians: await read('/:organizationId/students/:studentId/guardians'),
    inboxConversations: await read('/:organizationId/inbox/conversations'),
    inboxConversation: await read('/:organizationId/inbox/conversations/:conversationId'),
    inboxUnreadCount: await read('/:organizationId/inbox/unread-count'),
    announcements: await read('/:organizationId/announcements'),
    announcement: await read('/:organizationId/announcements/:announcementId'),
    announcementUnreadCount: await read('/:organizationId/announcements/unread-count'),
    announcementAudiences: await read('/:organizationId/announcements/audiences'),
    discussions: await read('/:organizationId/discussions'),
    discussion: await read('/:organizationId/discussions/:topicId'),
    discussionUnreadCount: await read('/:organizationId/discussions/unread-count'),
    discussionSpaces: await read('/:organizationId/discussions/spaces'),
    materialSpaces: await read('/:organizationId/materials/spaces'),
    groupMaterials: await read(`/:organizationId/materials?space_kind=GROUP&space_id=${yllka.groupId}`),
    assignmentGroups: await read('/:organizationId/assignments/groups'),
    groupAssignments: await read(`/:organizationId/assignments?group_id=${yllka.groupId}`),
    assignment: await read('/:organizationId/assignments/:assignmentId'),
    invoices: await read('/:organizationId/invoices'),
    testGroups: await read('/:organizationId/tests/groups'),
    groupTests: await read(`/:organizationId/tests?group_id=${yllka.groupId}`),
    testSheet: await read('/:organizationId/tests/:testId'),
    notifications: await read('/:organizationId/notifications'),
    notificationUnreadCount: await read('/:organizationId/notifications/unread-count'),
  }
}

beforeEach(async () => {
  oxford = await seedOrganization({ name: 'Oxford Academy', slug: 'oxford' })
  yllka = await seedOrganization({ name: 'Yllka Kindergarten', slug: 'yllka' })
  oxfordOwnerAuth = await loginAs('owner@oxford.test')
})

describe('organization isolation', () => {
  it('sweeps every organization-scoped route', () => {
    const swept = SCOPED_ENDPOINTS.map((endpoint) => `${endpoint.method.toUpperCase()} ${endpoint.route}`)

    expect([...swept].sort()).toEqual(registeredScopedRoutes().sort())
  })

  it('refuses a member of another organization on every endpoint and leaves the data unchanged', async () => {
    const before = await yllkaAsItsOwnerSeesIt()

    for (const endpoint of SCOPED_ENDPOINTS) {
      const response = await send({ ...endpoint, ids: yllka, auth: oxfordOwnerAuth })
      expect([403, 404], `${endpoint.method.toUpperCase()} ${endpoint.route} answered ${response.status}`).toContain(response.status)
    }

    expect(await yllkaAsItsOwnerSeesIt()).toEqual(before)
  })

  it('does not reach another organization’s records through ids in its own paths', async () => {
    const before = await yllkaAsItsOwnerSeesIt()
    // Oxford's own organization id with Yllka's member, location, department, academic period, student, lecturer, course, group, substitution, enrolment, reschedule, invitation and material ids
    const mixed: TargetIds = { ...yllka, organizationId: oxford.organizationId }

    // The guardian-only, lecturer-only and student-only routes refuse the owner outright; the next tests sweep them as a guardian, a lecturer and a student
    for (const endpoint of SCOPED_ENDPOINTS.filter((item) => !item.route.includes('/me/') && !item.route.includes('/parent-notes/') && !item.route.endsWith('/submission') && !/\/attempt(\/|$)/.test(item.route) && /:(membership|location|room|department|year|term|holiday|student|lecturer|course|group|substitution|enrolment|reschedule|invitation|guardian|conversation|message|announcement|topic|reply|material|assignment|submission|test|notification|invoice)Id/.test(item.route))) {
      const response = await send({ ...endpoint, ids: mixed, auth: oxfordOwnerAuth })
      expect(response.status, `${endpoint.method.toUpperCase()} ${endpoint.route} answered ${response.status}`).toBe(404)
    }

    expect(await yllkaAsItsOwnerSeesIt()).toEqual(before)
  })

  it('does not link records to another organization through ids in the request body', async () => {
    const before = await yllkaAsItsOwnerSeesIt()
    const department = { name: 'Sciences', description: '', location_id: yllka.locationId }

    const created = await send({ method: 'post', route: '/:organizationId/departments', body: department, ids: oxford, auth: oxfordOwnerAuth })
    const updated = await send({ method: 'put', route: '/:organizationId/departments/:departmentId', body: department, ids: oxford, auth: oxfordOwnerAuth })
    await send({ method: 'post', route: '/:organizationId/locations', body: { ...LOCATION, name: 'Second campus', is_main: false }, ids: oxford, auth: oxfordOwnerAuth })
    const removedMain = await request(app)
      .delete(toPath({ route: '/:organizationId/locations/:locationId', ids: oxford }))
      .query({ newMainId: yllka.locationId })
      .set('Authorization', oxfordOwnerAuth)
    await send({ method: 'post', route: '/:organizationId/academic-periods/years', body: { ...YEAR, is_current: false }, ids: oxford, auth: oxfordOwnerAuth })
    const removedCurrentYear = await request(app)
      .delete(toPath({ route: '/:organizationId/academic-periods/years/:yearId', ids: oxford }))
      .query({ newCurrentId: yllka.yearId })
      .set('Authorization', oxfordOwnerAuth)
    const lecturerWithYllkaLocation = await send({ method: 'post', route: '/:organizationId/lecturers', body: { ...LECTURER, location_ids: [yllka.locationId] }, ids: oxford, auth: oxfordOwnerAuth })
    const lecturerWithYllkaDepartment = await send({ method: 'put', route: '/:organizationId/lecturers/:lecturerId', body: { ...LECTURER, department_id: yllka.departmentId }, ids: oxford, auth: oxfordOwnerAuth })
    const courseWithYllkaDepartment = await send({ method: 'post', route: '/:organizationId/courses', body: { ...COURSE, department_id: yllka.departmentId }, ids: oxford, auth: oxfordOwnerAuth })
    const editedCourseWithYllkaDepartment = await send({ method: 'put', route: '/:organizationId/courses/:courseId', body: { ...COURSE, department_id: yllka.departmentId }, ids: oxford, auth: oxfordOwnerAuth })
    const ownGroup = groupBody(oxford)
    const groupsWithYllkaIds = [
      { ...ownGroup, course_id: yllka.courseId },
      { ...ownGroup, academic_year_id: yllka.yearId },
      { ...ownGroup, academic_term_id: yllka.termId },
      { ...ownGroup, room_id: yllka.roomId },
      { ...ownGroup, lecturer_id: yllka.lecturerId, lecturer_effective_from: '2027-10-01' },
    ]
    const addedGroups = await Promise.all(groupsWithYllkaIds.map((body) => send({ method: 'post', route: '/:organizationId/groups', body, ids: oxford, auth: oxfordOwnerAuth })))
    const editedGroups = await Promise.all(groupsWithYllkaIds.map((body) => send({ method: 'put', route: '/:organizationId/groups/:groupId', body, ids: oxford, auth: oxfordOwnerAuth })))
    const yllkaSubstitutionInOxfordGroup: TargetIds = { ...oxford, substitutionId: yllka.substitutionId }
    const editedYllkaSubstitution = await send({ method: 'put', route: '/:organizationId/groups/:groupId/substitutions/:substitutionId', body: { ...SUBSTITUTION, lecturer_id: oxford.lecturerId }, ids: yllkaSubstitutionInOxfordGroup, auth: oxfordOwnerAuth })
    const cancelledYllkaSubstitution = await send({ method: 'post', route: '/:organizationId/groups/:groupId/substitutions/:substitutionId/cancel', ids: yllkaSubstitutionInOxfordGroup, auth: oxfordOwnerAuth })
    const enrolmentWithYllkaStudent = await send({ method: 'post', route: '/:organizationId/groups/:groupId/enrolments', body: { student_id: yllka.studentId }, ids: oxford, auth: oxfordOwnerAuth })
    const yllkaEnrolmentInOxfordGroup: TargetIds = { ...oxford, enrolmentId: yllka.enrolmentId }
    const withdrawnYllkaEnrolment = await send({ method: 'post', route: '/:organizationId/groups/:groupId/enrolments/:enrolmentId/withdraw', ids: yllkaEnrolmentInOxfordGroup, auth: oxfordOwnerAuth })
    const movedYllkaEnrolment = await send({ method: 'post', route: '/:organizationId/groups/:groupId/enrolments/:enrolmentId/move', body: { group_id: oxford.groupId }, ids: yllkaEnrolmentInOxfordGroup, auth: oxfordOwnerAuth })
    const movedToYllkaGroup = await send({ method: 'post', route: '/:organizationId/groups/:groupId/enrolments/:enrolmentId/move', body: { group_id: yllka.groupId }, ids: oxford, auth: oxfordOwnerAuth })
    const markedYllkaStudent = await send({ method: 'put', route: '/:organizationId/attendance/groups/:groupId/:date/:startTime/students/:studentId', body: MARK, ids: { ...oxford, studentId: yllka.studentId }, auth: oxfordOwnerAuth })
    const cancelledYllkaReschedule = await send({ method: 'post', route: '/:organizationId/groups/:groupId/reschedules/:rescheduleId/cancel', ids: { ...oxford, rescheduleId: yllka.rescheduleId }, auth: oxfordOwnerAuth })
    const announcementToYllkaCourse = await send({ method: 'post', route: '/:organizationId/announcements', body: { ...ANNOUNCEMENT, audience_kind: 'COURSE', course_id: yllka.courseId }, ids: oxford, auth: oxfordOwnerAuth })
    const announcementToYllkaGroup = await send({ method: 'post', route: '/:organizationId/announcements', body: { ...ANNOUNCEMENT, audience_kind: 'GROUP', group_id: yllka.groupId }, ids: oxford, auth: oxfordOwnerAuth })
    const editedToYllkaCourse = await send({ method: 'put', route: '/:organizationId/announcements/:announcementId', body: { ...ANNOUNCEMENT, publish_mode: undefined, audience_kind: 'COURSE', course_id: yllka.courseId }, ids: oxford, auth: oxfordOwnerAuth })
    const editedToYllkaGroup = await send({ method: 'put', route: '/:organizationId/announcements/:announcementId', body: { ...ANNOUNCEMENT, publish_mode: undefined, audience_kind: 'GROUP', group_id: yllka.groupId }, ids: oxford, auth: oxfordOwnerAuth })
    const topicInYllkaGroup = await send({ method: 'post', route: '/:organizationId/discussions', body: { ...DISCUSSION_TOPIC, space_kind: 'GROUP', space_id: yllka.groupId }, ids: oxford, auth: oxfordOwnerAuth })
    const topicInYllkaCourse = await send({ method: 'post', route: '/:organizationId/discussions', body: { ...DISCUSSION_TOPIC, space_kind: 'COURSE', space_id: yllka.courseId }, ids: oxford, auth: oxfordOwnerAuth })
    const yllkaReplyOnOxfordTopic = await send({ method: 'put', route: '/:organizationId/discussions/:topicId/replies/:replyId', body: DISCUSSION_REPLY, ids: { ...oxford, replyId: yllka.replyId }, auth: oxfordOwnerAuth })
    const removedYllkaReply = await send({ method: 'post', route: '/:organizationId/discussions/:topicId/replies/:replyId/remove', ids: { ...oxford, replyId: yllka.replyId }, auth: oxfordOwnerAuth })
    const linkInYllkaGroup = await send({ method: 'post', route: '/:organizationId/materials', body: { ...MATERIAL_LINK, space_kind: 'GROUP', space_id: yllka.groupId }, ids: oxford, auth: oxfordOwnerAuth })
    const linkInYllkaCourse = await send({ method: 'post', route: '/:organizationId/materials', body: { ...MATERIAL_LINK, space_kind: 'COURSE', space_id: yllka.courseId }, ids: oxford, auth: oxfordOwnerAuth })
    const fileInYllkaGroup = await request(app)
      .post(toPath({ route: '/:organizationId/materials/files', ids: oxford }))
      .set('Authorization', oxfordOwnerAuth)
      .field('title', 'Taken over')
      .field('description', '')
      .field('section', '')
      .field('space_kind', 'GROUP')
      .field('space_id', yllka.groupId)
      .attach('file', Buffer.from('Taken over'), { filename: 'taken.txt', contentType: 'text/plain' })
    const assignmentInYllkaGroup = await send({ method: 'post', route: '/:organizationId/assignments', body: { ...ASSIGNMENT, group_id: yllka.groupId }, ids: oxford, auth: oxfordOwnerAuth })
    const readYllkaGroupAssignments = await send({ method: 'get', route: `/:organizationId/assignments?group_id=${yllka.groupId}`, ids: oxford, auth: oxfordOwnerAuth })
    const testInYllkaGroup = await send({ method: 'post', route: '/:organizationId/tests', body: { ...TEST, group_id: yllka.groupId }, ids: oxford, auth: oxfordOwnerAuth })
    const readYllkaGroupTests = await send({ method: 'get', route: `/:organizationId/tests?group_id=${yllka.groupId}`, ids: oxford, auth: oxfordOwnerAuth })
    const readYllkaGradebook = await send({ method: 'get', route: `/:organizationId/grades?group_id=${yllka.groupId}`, ids: oxford, auth: oxfordOwnerAuth })
    const readYllkaTermOverview = await send({ method: 'get', route: `/:organizationId/grades/overview?term_id=${yllka.termId}`, ids: oxford, auth: oxfordOwnerAuth })
    const readYllkaGroupMaterials = await send({ method: 'get', route: `/:organizationId/materials?space_kind=GROUP&space_id=${yllka.groupId}`, ids: oxford, auth: oxfordOwnerAuth })
    const yllkaMessageInOxfordConversation: TargetIds = { ...oxford, messageId: yllka.messageId }
    const editedYllkaMessage = await send({ method: 'put', route: '/:organizationId/inbox/conversations/:conversationId/messages/:messageId', body: MESSAGE, ids: yllkaMessageInOxfordConversation, auth: oxfordOwnerAuth })
    const removedYllkaMessage = await send({ method: 'post', route: '/:organizationId/inbox/conversations/:conversationId/messages/:messageId/remove', ids: yllkaMessageInOxfordConversation, auth: oxfordOwnerAuth })
    const substitutionWithYllkaLecturer = await send({ method: 'post', route: '/:organizationId/groups/:groupId/substitutions', body: { ...SUBSTITUTION, lecturer_id: yllka.lecturerId }, ids: oxford, auth: oxfordOwnerAuth })
    const transferred = await send({
      method: 'post',
      route: '/:organizationId/settings/transfer-ownership',
      body: { membership_id: yllka.membershipId, password: 'password123' },
      ids: oxford,
      auth: oxfordOwnerAuth,
    })

    expect(created.status).toBe(400)
    expect(updated.status).toBe(400)
    expect(removedMain.status).toBe(400)
    expect(removedCurrentYear.status).toBe(400)
    expect(lecturerWithYllkaLocation.status).toBe(400)
    expect(lecturerWithYllkaDepartment.status).toBe(400)
    expect(await prisma.lecturerLocation.count({ where: { location_id: yllka.locationId } })).toBe(1)
    expect(await prisma.lecturer.count({ where: { department_id: yllka.departmentId } })).toBe(1)
    expect(courseWithYllkaDepartment.status).toBe(400)
    expect(editedCourseWithYllkaDepartment.status).toBe(400)
    expect(await prisma.course.count({ where: { department_id: yllka.departmentId } })).toBe(1)
    expect(addedGroups.map((response) => response.status)).toEqual([400, 400, 400, 400, 400])
    expect(editedGroups.map((response) => response.status)).toEqual([400, 400, 400, 400, 400])
    expect(await prisma.group.count({ where: { organization_id: oxford.organizationId } })).toBe(1)
    expect(await prisma.groupLecturerAssignment.count({ where: { lecturer_id: yllka.lecturerId, group: { organization_id: oxford.organizationId } } })).toBe(0)
    expect(await prisma.group.count({ where: { OR: [{ academic_year_id: yllka.yearId }, { academic_term_id: yllka.termId }] } })).toBe(0)
    expect(await prisma.group.count({ where: { OR: [{ course_id: yllka.courseId }, { room_id: yllka.roomId }] } })).toBe(1)
    expect(editedYllkaSubstitution.status).toBe(404)
    expect(cancelledYllkaSubstitution.status).toBe(404)
    expect(enrolmentWithYllkaStudent.status).toBe(400)
    expect(await prisma.groupEnrolment.count({ where: { student_id: yllka.studentId } })).toBe(1)
    expect(withdrawnYllkaEnrolment.status).toBe(404)
    expect(movedYllkaEnrolment.status).toBe(404)
    expect(movedToYllkaGroup.status).toBe(400)
    expect(await prisma.groupEnrolment.findUniqueOrThrow({ where: { id: oxford.enrolmentId }, select: { withdrawn_on: true } })).toEqual({ withdrawn_on: null })
    expect(markedYllkaStudent.status).toBe(404)
    expect(await prisma.attendanceRecord.count({ where: { student_id: yllka.studentId } })).toBe(1)
    expect(await prisma.attendanceRecord.count({ where: { group_id: oxford.groupId, student_id: yllka.studentId } })).toBe(0)
    expect(cancelledYllkaReschedule.status).toBe(404)
    expect(await prisma.lessonReschedule.findUniqueOrThrow({ where: { id: yllka.rescheduleId }, select: { cancelled_at: true } })).toEqual({ cancelled_at: null })
    expect(announcementToYllkaCourse.status).toBe(404)
    expect(announcementToYllkaGroup.status).toBe(404)
    expect(editedToYllkaCourse.status).toBe(404)
    expect(editedToYllkaGroup.status).toBe(404)
    expect(await prisma.announcement.count({ where: { organization_id: oxford.organizationId, audience_kind: 'SCHOOL' } })).toBe(1)
    expect(await prisma.announcement.count({ where: { organization_id: oxford.organizationId } })).toBe(1)
    expect(topicInYllkaGroup.status).toBe(404)
    expect(topicInYllkaCourse.status).toBe(404)
    expect(yllkaReplyOnOxfordTopic.status).toBe(404)
    expect(removedYllkaReply.status).toBe(404)
    expect(await prisma.discussionTopic.count({ where: { organization_id: oxford.organizationId } })).toBe(1)
    expect(await prisma.discussionReply.findUniqueOrThrow({ where: { id: yllka.replyId }, select: { status: true, body: true } })).toEqual({ status: 'ACTIVE', body: 'Yllka Kindergarten reply' })
    expect(linkInYllkaGroup.status).toBe(404)
    expect(linkInYllkaCourse.status).toBe(404)
    expect(fileInYllkaGroup.status).toBe(404)
    expect(readYllkaGroupMaterials.status).toBe(404)
    expect(assignmentInYllkaGroup.status).toBe(404)
    expect(readYllkaGroupAssignments.status).toBe(404)
    expect(readYllkaGradebook.status).toBe(404)
    expect(readYllkaTermOverview.status).toBe(404)
    expect(testInYllkaGroup.status).toBe(404)
    expect(readYllkaGroupTests.status).toBe(404)
    expect(await prisma.test.count({ where: { organization_id: oxford.organizationId } })).toBe(1)
    expect(await prisma.test.count({ where: { group_id: yllka.groupId } })).toBe(1)
    expect(await prisma.assignment.count({ where: { organization_id: oxford.organizationId } })).toBe(1)
    expect(await prisma.assignment.count({ where: { group_id: yllka.groupId } })).toBe(1)
    expect(await prisma.material.count({ where: { organization_id: oxford.organizationId } })).toBe(1)
    expect(await prisma.material.findUniqueOrThrow({ where: { id: yllka.materialId }, select: { title: true } })).toEqual({ title: 'Yllka Kindergarten reading' })
    expect(editedYllkaMessage.status).toBe(404)
    expect(removedYllkaMessage.status).toBe(404)
    expect(await prisma.message.findUniqueOrThrow({ where: { id: yllka.messageId }, select: { status: true, body: true } })).toEqual({ status: 'ACTIVE', body: 'Yllka Kindergarten private note' })
    expect(substitutionWithYllkaLecturer.status).toBe(400)
    expect(await prisma.groupSubstitution.count({ where: { lecturer_id: yllka.lecturerId } })).toBe(0)
    expect(transferred.status).toBe(404)
    expect(await prisma.membership.findUniqueOrThrow({ where: { id: yllka.membershipId }, select: { role: true } })).toEqual({ role: 'ADMIN' })
    expect((await request(app).get(toPath({ route: '/:organizationId/settings', ids: oxford })).set('Authorization', oxfordOwnerAuth)).status).toBe(200)
    expect(await yllkaAsItsOwnerSeesIt()).toEqual(before)
  })

  it('lets a guardian read only their own organization’s linked children', async () => {
    const guardianUser = await createUser({ email: 'parent@oxford.test' })
    await prisma.membership.create({ data: { user_id: guardianUser.id, organization_id: oxford.organizationId, role: 'GUARDIAN' } })
    const guardian = await prisma.guardian.create({ data: { organization_id: oxford.organizationId, first_name: 'Parent', last_name: 'Oxford', email: 'parent@oxford.test', user_id: guardianUser.id } })
    await prisma.studentGuardian.create({ data: { guardian_id: guardian.id, student_id: oxford.studentId, relationship: 'MOTHER' } })
    const before = await yllkaAsItsOwnerSeesIt()
    const auth = await loginAs('parent@oxford.test')
    const route = '/:organizationId/me/children/:studentId'

    expect((await send({ method: 'get', route, ids: oxford, auth })).status).toBe(200)
    expect((await send({ method: 'get', route, ids: yllka, auth })).status).toBe(403)
    expect((await send({ method: 'get', route, ids: { ...yllka, organizationId: oxford.organizationId }, auth })).status).toBe(404)
    expect((await send({ method: 'get', route: '/:organizationId/me/children', ids: oxford, auth })).body.data).toEqual([expect.objectContaining({ id: oxford.studentId })])
    expect(await yllkaAsItsOwnerSeesIt()).toEqual(before)
  })

  it('lets a timetable admin read only their own organization’s groups and moves', async () => {
    const timetable = await createUser({ email: 'timetable@oxford.test' })
    await prisma.membership.create({ data: { user_id: timetable.id, organization_id: oxford.organizationId, role: 'ADMIN', permissions: ['MANAGE_SCHEDULES'] } })
    const before = await yllkaAsItsOwnerSeesIt()
    const auth = await loginAs('timetable@oxford.test')
    const readable = ['/:organizationId/groups', '/:organizationId/groups/:groupId', '/:organizationId/groups/:groupId/reschedules', '/:organizationId/courses/options']

    for (const route of readable) {
      expect((await send({ method: 'get', route, ids: oxford, auth })).status, route).toBe(200)
      expect((await send({ method: 'get', route, ids: yllka, auth })).status, route).toBe(403)
    }
    for (const route of readable.filter((item) => item.includes(':groupId'))) {
      expect((await send({ method: 'get', route, ids: { ...yllka, organizationId: oxford.organizationId }, auth })).status, route).toBe(404)
    }
    expect((await send({ method: 'post', route: '/:organizationId/groups/:groupId/reschedules/:rescheduleId/cancel', ids: { ...oxford, rescheduleId: yllka.rescheduleId }, auth })).status).toBe(404)
    expect(await yllkaAsItsOwnerSeesIt()).toEqual(before)
  })

  it('refuses lecturers on another organization’s registers, even for a group they teach there', async () => {
    const lecturer = await createUser({ email: 'lecturer@yllka.test' })
    await prisma.membership.createMany({
      data: [
        { user_id: lecturer.id, organization_id: yllka.organizationId, role: 'LECTURER' },
        { user_id: lecturer.id, organization_id: oxford.organizationId, role: 'LECTURER' },
      ],
    })
    await prisma.lecturer.update({ where: { id: yllka.lecturerId }, data: { user_id: lecturer.id } })
    const yllkaOnly = await createUser({ email: 'only@yllka.test' })
    await prisma.membership.create({ data: { user_id: yllkaOnly.id, organization_id: yllka.organizationId, role: 'LECTURER' } })
    const before = await yllkaAsItsOwnerSeesIt()
    const lecturerAuth = await loginAs('lecturer@yllka.test')
    const yllkaOnlyAuth = await loginAs('only@yllka.test')
    const attendanceEndpoints = SCOPED_ENDPOINTS.filter((endpoint) => endpoint.route.includes('/attendance/'))

    expect((await send({ method: 'get', route: '/:organizationId/attendance/groups/:groupId/:date/:startTime', ids: yllka, auth: lecturerAuth })).status).toBe(200)
    for (const endpoint of attendanceEndpoints) {
      const label = `${endpoint.method.toUpperCase()} ${endpoint.route}`
      expect((await send({ ...endpoint, ids: oxford, auth: yllkaOnlyAuth })).status, label).toBe(403)
      // A member of both, whose lecturer record is Yllka's, reaches neither Oxford's groups nor Yllka's through Oxford
      if (endpoint.route.includes(':groupId')) {
        expect((await send({ ...endpoint, ids: oxford, auth: lecturerAuth })).status, label).toBe(403)
        expect((await send({ ...endpoint, ids: { ...yllka, organizationId: oxford.organizationId }, auth: lecturerAuth })).status, label).toBe(404)
      }
    }
    expect((await send({ method: 'get', route: `/:organizationId/attendance/groups?date=${LESSON_DATE}`, ids: oxford, auth: lecturerAuth })).body.data).toEqual([])

    expect(await yllkaAsItsOwnerSeesIt()).toEqual(before)
  })

  it('refuses lecturers on another organization’s notes to parents', async () => {
    const lecturer = await createUser({ email: 'lecturer@yllka.test' })
    await prisma.membership.createMany({
      data: [
        { user_id: lecturer.id, organization_id: yllka.organizationId, role: 'LECTURER' },
        { user_id: lecturer.id, organization_id: oxford.organizationId, role: 'LECTURER' },
      ],
    })
    await prisma.lecturer.update({ where: { id: yllka.lecturerId }, data: { user_id: lecturer.id } })
    const yllkaOnly = await createUser({ email: 'only@yllka.test' })
    await prisma.membership.create({ data: { user_id: yllkaOnly.id, organization_id: yllka.organizationId, role: 'LECTURER' } })
    const before = await yllkaAsItsOwnerSeesIt()
    const lecturerAuth = await loginAs('lecturer@yllka.test')
    const yllkaOnlyAuth = await loginAs('only@yllka.test')
    const noteEndpoints = SCOPED_ENDPOINTS.filter((endpoint) => endpoint.route.includes('/parent-notes/'))

    for (const endpoint of noteEndpoints) {
      const label = `${endpoint.method.toUpperCase()} ${endpoint.route}`
      expect((await send({ ...endpoint, ids: oxford, auth: yllkaOnlyAuth })).status, label).toBe(403)
      // A member of both, whose lecturer record is Yllka's, writes to nobody in Oxford, nor to Yllka's students through Oxford
      if (endpoint.route.includes(':studentId')) {
        expect((await send({ ...endpoint, ids: oxford, auth: lecturerAuth })).status, label).toBe(403)
        expect((await send({ ...endpoint, ids: { ...yllka, organizationId: oxford.organizationId }, auth: lecturerAuth })).status, label).toBe(403)
      }
    }
    expect((await send({ method: 'get', route: '/:organizationId/parent-notes/groups', ids: oxford, auth: lecturerAuth })).body.data).toEqual([])
    expect((await send({ method: 'get', route: '/:organizationId/parent-notes/conversations', ids: oxford, auth: lecturerAuth })).body.data).toEqual([])

    expect(await yllkaAsItsOwnerSeesIt()).toEqual(before)
  })

  it('keeps each organization’s invoices to itself, for its staff and for its students', async () => {
    const oxfordInvoices = await send({ method: 'get', route: '/:organizationId/invoices', ids: oxford, auth: oxfordOwnerAuth })
    const yllkaInvoices = await send({ method: 'get', route: '/:organizationId/invoices', ids: yllka, auth: await loginAs('owner@yllka.test') })
    // Oxford's owner on Yllka's path, and Yllka's invoice voided through Oxford's path
    const crossRead = await send({ method: 'get', route: '/:organizationId/invoices', ids: yllka, auth: oxfordOwnerAuth })
    const crossVoid = await send({ method: 'post', route: '/:organizationId/invoices/:invoiceId/void', ids: { ...yllka, organizationId: oxford.organizationId }, auth: oxfordOwnerAuth })

    expect((oxfordInvoices.body.data as { id: string }[]).map((invoice) => invoice.id)).toEqual([oxford.invoiceId])
    expect((yllkaInvoices.body.data as { id: string }[]).map((invoice) => invoice.id)).toEqual([yllka.invoiceId])
    expect(crossRead.status).toBe(403)
    expect(crossVoid.status).toBe(404)
    expect((await prisma.invoice.findUniqueOrThrow({ where: { id: yllka.invoiceId } })).status).toBe('OPEN')
  })

  it('refuses students on another organization’s assignments, hand-ins and tests, even with their own organization in the path', async () => {
    const studentUser = await createUser({ email: 'student@yllka.test' })
    await prisma.membership.createMany({
      data: [
        { user_id: studentUser.id, organization_id: yllka.organizationId, role: 'STUDENT' },
        { user_id: studentUser.id, organization_id: oxford.organizationId, role: 'STUDENT' },
      ],
    })
    await prisma.student.update({ where: { id: yllka.studentId }, data: { user_id: studentUser.id } })
    const yllkaOnly = await createUser({ email: 'only@yllka.test' })
    await prisma.membership.create({ data: { user_id: yllkaOnly.id, organization_id: yllka.organizationId, role: 'STUDENT' } })
    const before = await yllkaAsItsOwnerSeesIt()
    const studentAuth = await loginAs('student@yllka.test')
    const yllkaOnlyAuth = await loginAs('only@yllka.test')
    const assignmentEndpoints = SCOPED_ENDPOINTS.filter((endpoint) => endpoint.route.includes('/assignments'))

    expect((await send({ method: 'get', route: '/:organizationId/assignments/mine', ids: yllka, auth: studentAuth })).body.data).toEqual([expect.objectContaining({ id: yllka.assignmentId })])
    for (const endpoint of assignmentEndpoints) {
      const label = `${endpoint.method.toUpperCase()} ${endpoint.route}`
      expect((await send({ ...endpoint, ids: oxford, auth: yllkaOnlyAuth })).status, label).toBe(403)
      // A member of both, whose student record is Yllka's, reaches none of Yllka's assignments through Oxford
      if (endpoint.route.includes(':assignmentId')) {
        expect([403, 404], label).toContain((await send({ ...endpoint, ids: { ...yllka, organizationId: oxford.organizationId }, auth: studentAuth })).status)
      }
    }
    // Oxford's student record has no login for them, so through Oxford they have nothing and hand in nothing
    expect((await send({ method: 'get', route: '/:organizationId/assignments/mine', ids: oxford, auth: studentAuth })).status).toBe(403)
    expect((await send({ method: 'put', route: '/:organizationId/assignments/:assignmentId/submission', body: HAND_IN, ids: { ...yllka, organizationId: oxford.organizationId }, auth: studentAuth })).status).toBe(404)
    expect(await prisma.assignmentSubmission.count({ where: { organization_id: oxford.organizationId } })).toBe(1)
    // Tests the same way: their own through Yllka, nothing of Yllka's through Oxford
    expect((await send({ method: 'get', route: '/:organizationId/tests/mine', ids: yllka, auth: studentAuth })).body.data).toEqual([expect.objectContaining({ id: yllka.testId, result: expect.objectContaining({ points: 15 }) })])
    expect((await send({ method: 'get', route: '/:organizationId/tests/mine', ids: oxford, auth: studentAuth })).status).toBe(403)
    for (const endpoint of SCOPED_ENDPOINTS.filter((item) => item.route.includes('/tests'))) {
      const label = `${endpoint.method.toUpperCase()} ${endpoint.route}`
      expect((await send({ ...endpoint, ids: oxford, auth: yllkaOnlyAuth })).status, label).toBe(403)
      if (endpoint.route.includes(':testId')) expect([403, 404], label).toContain((await send({ ...endpoint, ids: { ...yllka, organizationId: oxford.organizationId }, auth: studentAuth })).status)
    }

    expect(await yllkaAsItsOwnerSeesIt()).toEqual(before)
  })
})
