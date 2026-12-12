import type { StudentAssignment } from '@shigjetademy/shared/assignments'
import type { MySchoolGroup } from '@shigjetademy/shared/students'
import type { StudentTest } from '@shigjetademy/shared/tests'

const AUTHOR = { membership_id: 'membership-1', first_name: 'Arben', last_name: 'Hoxha' }

export const TIMETABLE_GROUP: MySchoolGroup = {
  id: 'group-a',
  name: 'Group A',
  course: 'Mathematics',
  academic_year: '2026–27',
  academic_term: 'Autumn term',
  location: 'Room 101',
  lecturer: 'Arben Hoxha',
  payment: { payment_type: 'FREE' },
  schedule: [
    { weekday: 'MONDAY', start_time: '17:00', end_time: '18:30' },
    { weekday: 'WEDNESDAY', start_time: '09:00', end_time: '10:30' },
  ],
}

type BuildAssignmentParams = {
  id: string
  title: string
  dueAt: string
  status?: StudentAssignment['status']
}

export const buildStudentAssignment = ({ id, title, dueAt, status = 'NOT_HANDED_IN' }: BuildAssignmentParams): StudentAssignment => ({
  id,
  group: { id: 'group-a', name: 'Group A', course_name: 'Mathematics' },
  title,
  instructions: 'Do it.',
  due_at: dueAt,
  max_points: null,
  accepts_late_hand_ins: true,
  file: null,
  author: AUTHOR,
  created_at: '2026-10-01T10:00:00.000Z',
  updated_at: '2026-10-01T10:00:00.000Z',
  can_edit: false,
  can_remove: false,
  status,
  hand_in: null,
  is_closed: false,
  can_hand_in: true,
})

type BuildTestParams = {
  id: string
  title: string
  heldAt: string
}

export const buildStudentTest = ({ id, title, heldAt }: BuildTestParams): StudentTest => ({
  id,
  group: { id: 'group-a', name: 'Group A', course_name: 'Mathematics' },
  title,
  description: null,
  format: 'PAPER',
  held_at: heldAt,
  closes_at: null,
  time_limit_minutes: null,
  max_points: 100,
  released_at: null,
  question_count: 0,
  author: AUTHOR,
  created_at: '2026-10-01T10:00:00.000Z',
  updated_at: '2026-10-01T10:00:00.000Z',
  can_edit: false,
  can_remove: false,
  result: null,
  attempt: null,
})
