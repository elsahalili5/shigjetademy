import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { AuthUser } from '@shigjetademy/shared/auth'
import type { GradeColumn, StudentGroupGrades } from '@shigjetademy/shared/grades'
import type { MyChild, MyChildDetail } from '@shigjetademy/shared/guardians'
import type { MyChildNote } from '@shigjetademy/shared/parent-notes'
import { buildUser, DEFAULT_SETTINGS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const GUARDIAN_MEMBERSHIPS: AuthUser['memberships'] = [
  { id: 'membership-5', role: 'GUARDIAN', permissions: [], organization: { id: 'org-1', name: 'Oxford Academy', type: 'ACADEMY', status: 'ACTIVE', ...DEFAULT_SETTINGS } },
]

const ARTA: MyChild = { id: 'student-1', first_name: 'Arta', last_name: 'Gashi' }
const BESA: MyChild = { id: 'student-2', first_name: 'Besa', last_name: 'Gashi' }

const DETAIL: MyChildDetail = {
  student: ARTA,
  groups: [{ id: 'group-a', name: 'Group A', course: 'Mathematics', academic_year: '2026–27', academic_term: 'Autumn term', location: 'Room 101', lecturer: 'Arben Hoxha', payment: { payment_type: 'FREE' }, schedule: [{ weekday: 'WEDNESDAY', start_time: '17:00', end_time: '18:30' }] }],
  rescheduled_lessons: [
    { id: 'move-1', group: { id: 'group-a', name: 'Group A', course: 'Mathematics' }, original_date: '2026-11-04', original_start_time: '17:00', new_date: '2026-11-06', new_start_time: '16:00', new_end_time: '17:30' },
  ],
  attendance: [
    { date: '2026-10-14', group: { id: 'group-a', name: 'Group A' }, start_time: '17:00', status: 'ABSENT' },
    { date: '2026-10-07', group: { id: 'group-a', name: 'Group A' }, start_time: '17:00', status: 'PRESENT' },
  ],
  summary: { present: 1, tardy: 0, absent: 1, rate: 50 },
}

const NOTES: MyChildNote[] = [
  { id: 'note-2', body: 'Arta led the group work today.', created_at: '2026-11-05T10:30:00.000Z', author: { first_name: 'Teuta', last_name: 'Krasniqi' } },
  { id: 'note-1', body: 'Please bring the workbook on Monday.', created_at: '2026-11-02T08:00:00.000Z', author: { first_name: 'Arben', last_name: 'Hoxha' } },
]

const LIMITS: GradeColumn = { kind: 'ASSIGNMENT', id: 'a-1', title: 'Limits worksheet', date: '2026-10-20T16:00:00.000Z', max_points: 20 }
const UNIT_TEST: GradeColumn = { kind: 'TEST', id: 't-1', title: 'Unit 3 test', date: '2026-11-01T08:00:00.000Z', max_points: 40 }
const QUIZ: GradeColumn = { kind: 'ASSIGNMENT', id: 'a-2', title: 'Derivatives quiz', date: '2026-11-10T16:00:00.000Z', max_points: 10 }
const FINAL: GradeColumn = { kind: 'TEST', id: 't-2', title: 'Final', date: '2026-11-15T08:00:00.000Z', max_points: 100 }

const GRADES: StudentGroupGrades[] = [
  {
    group: { id: 'group-a', name: 'Group A', course_name: 'Mathematics', is_archived: false },
    grades: [
      { column: LIMITS, cell: { column_id: LIMITS.id, status: 'MARKED', points: 15, feedback: 'Check question 4.' } },
      { column: UNIT_TEST, cell: { column_id: UNIT_TEST.id, status: 'MARKED', points: 30, feedback: null } },
      { column: QUIZ, cell: { column_id: QUIZ.id, status: 'MISSING', points: null, feedback: null } },
      { column: FINAL, cell: { column_id: FINAL.id, status: 'ABSENT', points: null, feedback: null } },
    ],
    average: { points: 45, max_points: 60, percent: 75 },
  },
]

type ServeParams = {
  detail?: MyChildDetail
  children?: MyChild[]
  notes?: MyChildNote[]
  grades?: StudentGroupGrades[]
}

const serve = ({ detail = DETAIL, children = [ARTA, BESA], notes = [], grades = [] }: ServeParams = {}) =>
  server.use(
    http.get(`*/api/organizations/org-1/me/children/${ARTA.id}/notes`, () => HttpResponse.json({ data: notes })),
    http.get(`*/api/organizations/org-1/me/children/${ARTA.id}/assignments`, () => HttpResponse.json({ data: [] })),
    http.get(`*/api/organizations/org-1/me/children/${ARTA.id}/grades`, () => HttpResponse.json({ data: grades })),
    http.get('*/api/organizations/org-1/me/children', () => HttpResponse.json({ data: children })),
    http.get(`*/api/organizations/org-1/me/children/${ARTA.id}`, () => HttpResponse.json({ data: detail })),
  )

const PATH = `/dashboard/my-children/${ARTA.id}`

describe('MyChildPage', () => {
  it('shows the child’s groups, weekly schedule, attendance rate and history, with a way back to My children', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serve()
    renderRoute(PATH)

    expect(await screen.findByRole('heading', { level: 1, name: 'Arta Gashi' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to My children' })).toHaveAttribute('href', '/dashboard/my-children')
    expect(within(screen.getByRole('region', { name: 'Groups' })).getByText('Group A')).toBeInTheDocument()
    const schedule = within(screen.getByRole('region', { name: 'Weekly schedule' }))
    expect(schedule.getByText('Mathematics · Autumn term · Room 101')).toBeInTheDocument()
    expect(schedule.getByText(/Wed/)).toHaveTextContent('17:00')
    expect(within(screen.getByRole('region', { name: 'Rescheduled lessons' })).getByText('Group A · Mathematics')).toBeInTheDocument()
    expect(screen.getByText('50%')).toBeInTheDocument()
    const rows = within(screen.getByRole('list', { name: 'Attendance history' })).getAllByRole('listitem')
    expect(rows[0]).toHaveTextContent('Absent')
    expect(rows[1]).toHaveTextContent('Present')
  })

  it('shows no staff sections: no guardians list and no invite or edit actions', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serve()
    renderRoute(PATH)

    await screen.findByRole('heading', { name: 'Arta Gashi' })
    expect(screen.queryByRole('region', { name: 'Guardians' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Add guardian|Invite|Edit|Unlink|Resend|Revoke/ })).not.toBeInTheDocument()
  })

  it('switches between the guardian’s children from the child’s page', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serve()
    renderRoute(PATH)

    const switcher = await screen.findByRole('navigation', { name: 'Switch child' })
    expect(within(switcher).getByRole('link', { name: 'Arta Gashi' })).toHaveAttribute('aria-current', 'page')
    expect(within(switcher).getByRole('link', { name: 'Besa Gashi' })).toHaveAttribute('href', '/dashboard/my-children/student-2')
  })

  it('leaves out the switcher for an only child', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serve({ children: [ARTA] })
    renderRoute(PATH)

    await screen.findByRole('heading', { name: 'Arta Gashi' })
    expect(screen.queryByRole('navigation', { name: 'Switch child' })).not.toBeInTheDocument()
  })

  it('says when there are no groups, schedule or attendance yet', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serve({ detail: { ...DETAIL, groups: [], rescheduled_lessons: [], attendance: [], summary: { present: 0, tardy: 0, absent: 0, rate: null } } })
    renderRoute(PATH)

    await screen.findByRole('heading', { name: 'Arta Gashi' })
    expect(within(screen.getByRole('region', { name: 'Groups' })).getByText('Not in any group right now.')).toBeInTheDocument()
    expect(screen.getByText('No lessons scheduled right now.')).toBeInTheDocument()
    expect(screen.getByText('No attendance recorded yet.')).toBeInTheDocument()
    expect(screen.getByText('Marks from their groups will show up here.')).toBeInTheDocument()
  })

  it('says the child isn’t theirs when the server answers 404', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    server.use(
      http.get('*/api/organizations/org-1/me/children', () => HttpResponse.json({ data: [] })),
      http.get('*/api/organizations/org-1/me/children/student-9', () => HttpResponse.json({ error: 'Child not found' }, { status: 404 })),
    )
    renderRoute('/dashboard/my-children/student-9')

    expect(await screen.findByText('Student not found.')).toBeInTheDocument()
    expect(screen.getByText('This child isn’t linked to you, or the link is old.')).toBeInTheDocument()
  })

  it('opens a child from the My children list', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serve()
    const { router, user } = renderRoute('/dashboard/my-children')

    await user.click(await screen.findByRole('link', { name: 'Arta Gashi' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Arta Gashi' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(PATH)
  })

  it('lists the notes teachers wrote about the child with their author and date, newest first', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serve({ notes: NOTES })
    renderRoute(PATH)

    const notes = within(await screen.findByRole('list', { name: 'Notes from teachers' })).getAllByRole('listitem')
    expect(notes).toHaveLength(2)
    expect(notes[0]).toHaveTextContent('Arta led the group work today.')
    expect(notes[0]).toHaveTextContent('Teuta Krasniqi')
    expect(notes[0]).toHaveTextContent('5 Nov 2026')
    expect(notes[1]).toHaveTextContent('Arben Hoxha')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('says when no teacher has written yet', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serve()
    renderRoute(PATH)

    expect(await screen.findByText('When a teacher writes to you about your child, it shows up here.')).toBeInTheDocument()
  })

  it('offers a retry when the notes fail to load', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serve()
    server.use(http.get(`*/api/organizations/org-1/me/children/${ARTA.id}/notes`, () => HttpResponse.json({ error: 'Nope' }, { status: 500 })))
    renderRoute(PATH)

    const alert = await screen.findByText('We couldn’t load the notes.')
    expect(alert).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })

  it('shows the child’s marks and test results with feedback and average in each group', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serve({ grades: GRADES })
    renderRoute(`${PATH}?tab=progress`)

    const grades = within(await screen.findByRole('region', { name: 'Grades' }))
    const groupA = within(await grades.findByRole('region', { name: 'Group A · Mathematics' }))
    expect(groupA.getByText('Average 75%')).toBeInTheDocument()
    const items = groupA.getAllByRole('listitem')
    expect(within(items[0]).getByText('15 / 20')).toBeInTheDocument()
    expect(within(items[0]).getByText('Check question 4.')).toBeInTheDocument()
    expect(within(items[1]).getByText('30 / 40')).toBeInTheDocument()
    expect(within(items[2]).getByText('Missing')).toBeInTheDocument()
    expect(within(items[3]).getByText('Absent')).toBeInTheDocument()
  })

  it('shows the child’s overall average and their marks over time above the groups', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serve({ grades: GRADES })
    renderRoute(`${PATH}?tab=progress`)

    const grades = within(await screen.findByRole('region', { name: 'Grades' }))
    expect(await grades.findByText('Overall average')).toBeInTheDocument()
    expect(grades.getByText('45 of 60 points across one group')).toBeInTheDocument()
    expect(grades.getByRole('figure', { name: 'Marks over the term' })).toBeInTheDocument()
  })

  it('says when the child has no grades yet', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serve()
    renderRoute(`${PATH}?tab=progress`)

    expect(await screen.findByText('No grades yet')).toBeInTheDocument()
  })
})
