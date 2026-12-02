import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '@shigjetademy/shared/auth'
import type { StudentAssignment } from '@shigjetademy/shared/assignments'
import type { MySchool } from '@shigjetademy/shared/students'
import type { StudentTest } from '@shigjetademy/shared/tests'
import { buildUser, DEFAULT_SETTINGS, OWNER_MEMBERSHIPS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'
import { buildStudentAssignment, buildStudentTest, TIMETABLE_GROUP } from '#/test/timetable-fixtures'

const STUDENT_MEMBERSHIPS: AuthUser['memberships'] = [
  { id: 'membership-9', role: 'STUDENT', permissions: [], organization: { id: 'org-1', name: 'Oxford Academy', type: 'ACADEMY', status: 'ACTIVE', ...DEFAULT_SETTINGS } },
]

const STUDENT = buildUser({ first_name: 'Arta', last_name: 'Gashi', email: 'arta@student.test', memberships: STUDENT_MEMBERSHIPS })

const MY_SCHOOL: MySchool = {
  organization: { id: 'org-1', name: 'Oxford Academy' },
  student: { first_name: 'Arta', last_name: 'Gashi', student_number: 'STU-0007' },
  academic_year: { name: '2026–27', start_date: '2026-09-01', end_date: '2027-06-30' },
  term: { name: 'Autumn term', start_date: '2026-09-01', end_date: '2026-12-20' },
  groups: [TIMETABLE_GROUP],
  rescheduled_lessons: [],
}

type OpenParams = {
  mySchool?: MySchool
  assignments?: StudentAssignment[]
  tests?: StudentTest[]
}

const open = async ({ mySchool = MY_SCHOOL, assignments = [], tests = [] }: OpenParams = {}) => {
  signInAs(STUDENT)
  server.use(
    http.get('*/api/organizations/org-1/me/student', () => HttpResponse.json({ data: mySchool })),
    http.get('*/api/organizations/org-1/assignments/mine', () => HttpResponse.json({ data: assignments })),
    http.get('*/api/organizations/org-1/tests/mine', () => HttpResponse.json({ data: tests })),
  )
  const rendered = renderRoute('/dashboard/timetable')
  const week = await screen.findByRole('list', { name: 'Weekly timetable' })
  return { ...rendered, week }
}

const getDay = (week: HTMLElement, name: RegExp) => within(week).getByRole('heading', { name }).closest('li') as HTMLElement

beforeEach(() => {
  // Wednesday 4 November 2026 in Belgrade
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-04T10:00:00.000Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Student timetable', () => {
  it('shows the week’s days from the organization’s first day, with lessons, room and lecturer', async () => {
    const { week } = await open()

    expect(within(week).getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['Monday 2', 'Tuesday 3', 'Wednesday 4Today', 'Thursday 5', 'Friday 6', 'Saturday 7', 'Sunday 8'])
    const monday = getDay(week, /Monday/)
    expect(monday).toHaveTextContent('17:00–18:30')
    expect(monday).toHaveTextContent('Group A')
    expect(monday).toHaveTextContent('Mathematics')
    expect(monday).toHaveTextContent('Room 101')
    expect(monday).toHaveTextContent('Arben Hoxha')
    expect(getDay(week, /Tuesday/)).toHaveTextContent('Nothing planned')
  })

  it('marks today in the organization’s time zone', async () => {
    const { week } = await open()

    const wednesday = getDay(week, /Wednesday/)
    expect(wednesday).toHaveAttribute('aria-current', 'date')
    expect(within(week).getAllByText('Today')).toHaveLength(1)
  })

  it('shows assignments due, with where the hand-in stands, and tests, on their day', async () => {
    const { week } = await open({
      assignments: [buildStudentAssignment({ id: 'a1', title: 'Fractions essay', dueAt: '2026-11-05T16:00:00.000Z' }), buildStudentAssignment({ id: 'a2', title: 'Algebra sheet', dueAt: '2026-11-05T08:00:00.000Z', status: 'HANDED_IN' })],
      tests: [buildStudentTest({ id: 't1', title: 'Unit test', heldAt: '2026-11-06T09:00:00.000Z' })],
    })

    const thursday = getDay(week, /Thursday/)
    const [early, late] = within(thursday).getAllByRole('listitem')
    expect(early).toHaveTextContent('Due 09:00')
    expect(early).toHaveTextContent('Algebra sheet')
    expect(early).toHaveTextContent('Handed in')
    expect(late).toHaveTextContent('Due 17:00')
    expect(late).toHaveTextContent('Fractions essay')
    expect(late).toHaveTextContent('To do')
    const friday = getDay(week, /Friday/)
    expect(friday).toHaveTextContent('Test 10:00')
    expect(friday).toHaveTextContent('Unit test')
  })

  it('shows a moved lesson on its new day with a Moved label, and not on its old one', async () => {
    const { week } = await open({
      mySchool: { ...MY_SCHOOL, rescheduled_lessons: [{ id: 'move-1', group: { id: 'group-a', name: 'Group A', course: 'Mathematics' }, original_date: '2026-11-02', original_start_time: '17:00', new_date: '2026-11-03', new_start_time: '16:00', new_end_time: '17:30' }] },
    })

    expect(getDay(week, /Monday/)).toHaveTextContent('Nothing planned')
    const tuesday = getDay(week, /Tuesday/)
    expect(tuesday).toHaveTextContent('16:00–17:30')
    expect(tuesday).toHaveTextContent('Moved')
    expect(tuesday).toHaveTextContent('Room 101')
  })

  it('moves between weeks and back to this one', async () => {
    const { week, user } = await open({ assignments: [buildStudentAssignment({ id: 'a1', title: 'Next week essay', dueAt: '2026-11-12T10:00:00.000Z' })] })
    expect(within(week).queryByText('Next week essay')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'This week' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Next week' }))

    expect(await screen.findByText('Next week essay')).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'Weekly timetable' })).queryByText('Today')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'This week' }))

    expect(screen.queryByText('Next week essay')).not.toBeInTheDocument()
    expect(screen.getByText('Today')).toBeInTheDocument()
  })

  it('says when no student record is linked yet', async () => {
    signInAs(STUDENT)
    server.use(
      http.get('*/api/organizations/org-1/me/student', () => HttpResponse.json({ data: { ...MY_SCHOOL, student: null } })),
      http.get('*/api/organizations/org-1/assignments/mine', () => HttpResponse.json({ data: [] })),
      http.get('*/api/organizations/org-1/tests/mine', () => HttpResponse.json({ data: [] })),
    )
    renderRoute('/dashboard/timetable')

    expect(await screen.findByText('Your school hasn’t linked your student record yet.')).toBeInTheDocument()
  })

  it('offers to try again when something fails to load', async () => {
    signInAs(STUDENT)
    server.use(
      http.get('*/api/organizations/org-1/me/student', () => HttpResponse.json({ data: MY_SCHOOL })),
      http.get('*/api/organizations/org-1/assignments/mine', () => HttpResponse.json({ error: 'Down' }, { status: 500 })),
      http.get('*/api/organizations/org-1/tests/mine', () => HttpResponse.json({ data: [] })),
    )
    renderRoute('/dashboard/timetable')

    expect(await screen.findByText('We couldn’t load the timetable.')).toBeInTheDocument()
  })

  it('sends anyone who isn’t a student back to their dashboard', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    const { router } = renderRoute('/dashboard/timetable')

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/overview'))
  })
})
