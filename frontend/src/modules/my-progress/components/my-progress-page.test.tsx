import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '@shigjetademy/shared/auth'
import type { StudentAssignment } from '@shigjetademy/shared/assignments'
import type { StudentGroupGrades } from '@shigjetademy/shared/grades'
import type { MyAttendance } from '@shigjetademy/shared/students'
import { buildUser, DEFAULT_SETTINGS, OWNER_MEMBERSHIPS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'
import { buildStudentAssignment } from '#/test/timetable-fixtures'

const STUDENT_MEMBERSHIPS: AuthUser['memberships'] = [
  { id: 'membership-9', role: 'STUDENT', permissions: [], organization: { id: 'org-1', name: 'Oxford Academy', type: 'ACADEMY', status: 'ACTIVE', ...DEFAULT_SETTINGS } },
]

const STUDENT = buildUser({ first_name: 'Arta', last_name: 'Gashi', email: 'arta@student.test', memberships: STUDENT_MEMBERSHIPS })

type BuildGroupGradesParams = {
  id: string
  name: string
  points: number | null
  maxPoints: number
}

const buildGroupGrades = ({ id, name, points, maxPoints }: BuildGroupGradesParams): StudentGroupGrades => ({
  group: { id, name, course_name: 'Mathematics', is_archived: false },
  grades:
    points === null
      ? []
      : [
          {
            column: { kind: 'ASSIGNMENT', id: `${id}-column`, title: 'Essay', date: '2026-10-20T10:00:00.000Z', max_points: maxPoints },
            cell: { column_id: `${id}-column`, status: 'MARKED', points, feedback: null },
          },
        ],
  average: points === null ? null : { points, max_points: maxPoints, percent: Math.round((points / maxPoints) * 100) },
})

const NO_ATTENDANCE: MyAttendance = { attendance: [], summary: { present: 0, tardy: 0, absent: 0, rate: null } }

type OpenParams = {
  grades?: StudentGroupGrades[]
  assignments?: StudentAssignment[]
  attendance?: MyAttendance
}

const serve = ({ grades = [], assignments = [], attendance = NO_ATTENDANCE }: OpenParams = {}) => {
  signInAs(STUDENT)
  server.use(
    http.get('*/api/organizations/org-1/grades/mine', () => HttpResponse.json({ data: grades })),
    http.get('*/api/organizations/org-1/assignments/mine', () => HttpResponse.json({ data: assignments })),
    http.get('*/api/organizations/org-1/me/student/attendance', () => HttpResponse.json({ data: attendance })),
  )
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-04T10:00:00.000Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('My progress', () => {
  it('shows the overall average, each group’s average, the work and the attendance', async () => {
    serve({
      grades: [buildGroupGrades({ id: 'g1', name: 'Group A', points: 90, maxPoints: 100 }), buildGroupGrades({ id: 'g2', name: 'Group B', points: 30, maxPoints: 100 })],
      assignments: [
        buildStudentAssignment({ id: 'a1', title: 'Later', dueAt: '2026-11-10T10:00:00.000Z' }),
        buildStudentAssignment({ id: 'a2', title: 'Missed', dueAt: '2026-10-30T10:00:00.000Z' }),
        buildStudentAssignment({ id: 'a3', title: 'In', dueAt: '2026-10-25T10:00:00.000Z', status: 'HANDED_IN' }),
        buildStudentAssignment({ id: 'a4', title: 'Done', dueAt: '2026-10-20T10:00:00.000Z', status: 'MARKED' }),
      ],
      attendance: { attendance: [], summary: { present: 7, tardy: 1, absent: 2, rate: 80 } },
    })
    renderRoute('/dashboard/progress')

    expect(await screen.findByRole('heading', { level: 1, name: 'My progress' })).toBeInTheDocument()
    expect(await screen.findByText('60%')).toBeInTheDocument()
    expect(screen.getByText('120 of 200 points across 2 groups')).toBeInTheDocument()
    const groups = screen.getByRole('region', { name: 'Your groups' })
    const [groupA, groupB] = within(groups).getAllByRole('listitem')
    expect(groupA).toHaveTextContent('Group A · Mathematics')
    expect(groupA).toHaveTextContent('90%')
    expect(groupB).toHaveTextContent('30%')
    expect(groupB).toHaveTextContent('Below 50%')
    expect(groupA).not.toHaveTextContent('Below 50%')
    const work = screen.getByRole('region', { name: 'Assignments' })
    expect(within(work).getByText('To do').nextElementSibling).toHaveTextContent('1')
    expect(within(work).getByText('Overdue').nextElementSibling).toHaveTextContent('1')
    expect(within(work).getByText('Waiting for a mark').nextElementSibling).toHaveTextContent('1')
    expect(within(work).getByText('Marked').nextElementSibling).toHaveTextContent('1')
    const attendance = screen.getByRole('region', { name: 'Attendance' })
    expect(within(attendance).getByText('80%')).toBeInTheDocument()
  })

  it('says so when nothing is marked, no work is set and no attendance is recorded', async () => {
    serve({ grades: [buildGroupGrades({ id: 'g1', name: 'Group A', points: null, maxPoints: 100 })] })
    renderRoute('/dashboard/progress')

    expect(await screen.findByText('Nothing marked yet.')).toBeInTheDocument()
    expect(screen.getByText('No average yet')).toBeInTheDocument()
    expect(screen.getByText('No assignments yet.')).toBeInTheDocument()
    expect(screen.getByText('No attendance recorded yet.')).toBeInTheDocument()
  })

  it('says when the student isn’t in any group yet', async () => {
    serve()
    renderRoute('/dashboard/progress')

    expect(await screen.findByText('You aren’t in any group yet.')).toBeInTheDocument()
  })

  it('offers to try again when something fails to load', async () => {
    signInAs(STUDENT)
    server.use(
      http.get('*/api/organizations/org-1/grades/mine', () => HttpResponse.json({ data: [] })),
      http.get('*/api/organizations/org-1/assignments/mine', () => HttpResponse.json({ data: [] })),
      http.get('*/api/organizations/org-1/me/student/attendance', () => HttpResponse.json({ error: 'Down' }, { status: 500 })),
    )
    renderRoute('/dashboard/progress')

    expect(await screen.findByText('We couldn’t load the progress.')).toBeInTheDocument()
  })

  it('sends anyone who isn’t a student back to their dashboard', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    const { router } = renderRoute('/dashboard/progress')

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/overview'))
  })
})
