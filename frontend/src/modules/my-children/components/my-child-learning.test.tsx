import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '@shigjetademy/shared/auth'
import type { StudentAssignment } from '@shigjetademy/shared/assignments'
import type { MyChild, MyChildDetail } from '@shigjetademy/shared/guardians'
import type { Material, MaterialSpace } from '@shigjetademy/shared/materials'
import type { StudentTest } from '@shigjetademy/shared/tests'
import { buildUser, DEFAULT_SETTINGS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'
import { buildStudentAssignment, buildStudentTest, TIMETABLE_GROUP } from '#/test/timetable-fixtures'

const GUARDIAN_MEMBERSHIPS: AuthUser['memberships'] = [
  { id: 'membership-5', role: 'GUARDIAN', permissions: [], organization: { id: 'org-1', name: 'Oxford Academy', type: 'ACADEMY', status: 'ACTIVE', ...DEFAULT_SETTINGS } },
]

const ARTA: MyChild = { id: 'student-1', first_name: 'Arta', last_name: 'Gashi' }
const BESA: MyChild = { id: 'student-2', first_name: 'Besa', last_name: 'Gashi' }

const DETAIL: MyChildDetail = {
  student: ARTA,
  groups: [TIMETABLE_GROUP],
  rescheduled_lessons: [],
  attendance: [],
  summary: { present: 0, tardy: 0, absent: 0, rate: null },
}

const CHILD = '*/api/organizations/org-1/me/children'

const ARTA_SPACE: MaterialSpace = { kind: 'GROUP', id: 'group-a', name: 'Group A', course_name: 'Mathematics', is_archived: false, can_post: false }

const NOTE: Material = {
  id: 'm-1',
  space: { kind: 'GROUP', id: 'group-a', name: 'Group A', course_name: 'Mathematics' },
  kind: 'NOTE',
  title: 'Read chapter 3',
  description: null,
  section: null,
  url: null,
  body: 'Before Monday.',
  file: null,
  author: { membership_id: 'membership-1', first_name: 'Arben', last_name: 'Hoxha' },
  created_at: '2026-11-02T10:00:00.000Z',
  updated_at: '2026-11-02T10:00:00.000Z',
  can_edit: false,
  can_remove: false,
}

type ServeParams = {
  assignments?: StudentAssignment[]
  tests?: StudentTest[]
}

const serve = ({ assignments = [], tests = [] }: ServeParams = {}) => {
  signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
  server.use(
    http.get(`${CHILD}/${ARTA.id}/assignments`, () => HttpResponse.json({ data: assignments })),
    http.get(`${CHILD}/${ARTA.id}/tests`, () => HttpResponse.json({ data: tests })),
    http.get(`${CHILD}/${ARTA.id}/materials/spaces`, () => HttpResponse.json({ data: [ARTA_SPACE] })),
    http.get(`${CHILD}/${ARTA.id}/materials`, () => HttpResponse.json({ data: [NOTE] })),
    http.get(`${CHILD}/${ARTA.id}`, () => HttpResponse.json({ data: DETAIL })),
    http.get(CHILD, () => HttpResponse.json({ data: [ARTA, BESA] })),
  )
}

beforeEach(() => {
  // Wednesday 4 November 2026 in Belgrade
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-04T10:00:00.000Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('A child’s learning view', () => {
  it('names the child, offers each part of their learning and keeps the tab when switching to a sibling', async () => {
    serve()
    renderRoute(`/dashboard/my-children/${ARTA.id}?tab=assignments`)

    expect(await screen.findByRole('heading', { level: 1, name: 'Arta Gashi' })).toBeInTheDocument()
    const sections = screen.getByRole('navigation', { name: 'Child sections' })
    expect(within(sections).getAllByRole('link').map((link) => link.textContent)).toEqual(['Overview', 'Lessons', 'Assignments', 'Tests', 'Progress', 'Materials', 'Payments', 'Certificates'])
    expect(within(sections).getByRole('link', { name: 'Assignments' })).toHaveAttribute('aria-current', 'page')
    expect(within(await screen.findByRole('navigation', { name: 'Switch child' })).getByRole('link', { name: 'Besa Gashi' })).toHaveAttribute('href', `/dashboard/my-children/${BESA.id}?tab=assignments`)
  })

  it('marks only the open tab as current, not the overview behind it', async () => {
    serve()
    renderRoute(`/dashboard/my-children/${ARTA.id}?tab=tests`)

    const sections = await screen.findByRole('navigation', { name: 'Child sections' })
    expect(within(sections).getByRole('link', { name: 'Tests' })).toHaveAttribute('aria-current', 'page')
    expect(within(sections).getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current')
    expect(within(sections).getAllByRole('link').filter((link) => link.getAttribute('aria-current') === 'page')).toHaveLength(1)
  })

  it('shows the child’s own assignments, not the parent’s or a sibling’s', async () => {
    serve({ assignments: [buildStudentAssignment({ id: 'a1', title: 'Fractions essay', dueAt: '2026-11-10T10:00:00.000Z' })] })
    renderRoute(`/dashboard/my-children/${ARTA.id}?tab=assignments`)

    const toDo = within(await screen.findByRole('region', { name: 'To do' }))
    expect(toDo.getByText('Fractions essay')).toBeInTheDocument()
    expect(toDo.getByRole('button', { name: 'Hand in Fractions essay' })).toBeInTheDocument()
  })

  it('hands in for the child through the child’s own route', async () => {
    const assignment = buildStudentAssignment({ id: 'a1', title: 'Fractions essay', dueAt: '2026-11-10T10:00:00.000Z' })
    serve({ assignments: [assignment] })
    let sent = ''
    server.use(
      http.put(`${CHILD}/${ARTA.id}/assignments/a1/submission`, async ({ request }) => {
        sent = await request.text()
        return HttpResponse.json({
          data: { ...assignment, status: 'HANDED_IN', hand_in: { id: 's1', text: 'x = 2', file: null, submitted_at: '2026-11-04T10:00:00.000Z', is_late: false, mark: null } },
        })
      }),
    )
    const { user } = renderRoute(`/dashboard/my-children/${ARTA.id}?tab=assignments`)

    await user.click(await screen.findByRole('button', { name: 'Hand in Fractions essay' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Hand in' }))
    await user.type(dialog.getByLabelText('Your answer'), 'x = 2')
    await user.click(dialog.getByRole('button', { name: 'Hand in' }))

    const done = within(await screen.findByRole('region', { name: 'Done' }))
    expect(done.getByText('x = 2')).toBeInTheDocument()
    expect(sent).toContain('x = 2')
  })

  it('shows the child’s tests', async () => {
    serve({ tests: [buildStudentTest({ id: 't1', title: 'Unit test', heldAt: '2026-11-12T09:00:00.000Z' })] })
    renderRoute(`/dashboard/my-children/${ARTA.id}?tab=tests`)

    expect(await screen.findByText('Unit test')).toBeInTheDocument()
  })

  it('shows the materials of the child’s groups, read-only', async () => {
    serve()
    renderRoute(`/dashboard/my-children/${ARTA.id}?tab=materials`)

    expect(await screen.findByText('Read chapter 3')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Add material/ })).not.toBeInTheDocument()
  })

  it('shows the child’s week with their lessons, assignments due and tests', async () => {
    serve({
      assignments: [buildStudentAssignment({ id: 'a1', title: 'Fractions essay', dueAt: '2026-11-05T16:00:00.000Z' })],
      tests: [buildStudentTest({ id: 't1', title: 'Unit test', heldAt: '2026-11-06T09:00:00.000Z' })],
    })
    renderRoute(`/dashboard/my-children/${ARTA.id}?tab=timetable`)

    const week = await screen.findByRole('list', { name: 'Weekly timetable' })
    // Both of the group's weekly lessons name the lecturer
    expect(within(week).getAllByText('Arben Hoxha')).toHaveLength(2)
    expect(within(week).getByText('Fractions essay')).toBeInTheDocument()
    expect(within(week).getByText('Unit test')).toBeInTheDocument()
  })

  it('falls back to the overview for a tab that does not exist', async () => {
    serve()
    renderRoute(`/dashboard/my-children/${ARTA.id}?tab=billing`)

    expect(await screen.findByRole('region', { name: 'Groups' })).toBeInTheDocument()
    expect(within(screen.getByRole('navigation', { name: 'Child sections' })).getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page')
  })

  it('keeps the overview as the default, with the tabs above it', async () => {
    serve()
    renderRoute(`/dashboard/my-children/${ARTA.id}`)

    expect(await screen.findByRole('region', { name: 'Groups' })).toBeInTheDocument()
    expect(within(screen.getByRole('navigation', { name: 'Child sections' })).getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page')
  })
})
