import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { AuthUser } from '@shigjetademy/shared/auth'
import type { LecturerPerformance, MyTeaching } from '@shigjetademy/shared/lecturers'
import { buildUser, DEFAULT_SETTINGS, OWNER_MEMBERSHIPS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const LECTURER_ID = '9b1c2f43-0d1e-4c55-9a3e-6b1f0c2a2b01'

const GROUP_A = { id: 'group-a', name: 'Group A', course_name: 'Mathematics', is_archived: false }

const AUTUMN = { id: 'term-autumn', name: 'Autumn', start_date: '2026-10-05', end_date: '2026-10-30', year_name: '2026–27' }
const SPRING = { id: 'term-spring', name: 'Spring', start_date: '2027-01-11', end_date: '2027-03-26', year_name: '2026–27' }

const PERFORMANCE: LecturerPerformance = {
  terms: [SPRING, AUTUMN],
  term: AUTUMN,
  lecturer: { id: LECTURER_ID, first_name: 'Arben', last_name: 'Hoxha' },
  load: { group_count: 1, student_count: 2, sessions_taught: 2, substitute_sessions: 0 },
  registers: { taken: 1, due: 2, rate: 50, missing_count: 1, missing: [{ group: GROUP_A, date: '2026-10-21', start_time: '11:00' }] },
  marking: { marked: 1, waiting: 1, average_days_to_mark: 2, tests_due: 1, tests_recorded: 1 },
  groups: [{ group: GROUP_A, student_count: 2, average: { points: 14, max_points: 30, percent: 47 }, below_pass_count: 1, sessions_taught: 2, attendance: { present: 1, tardy: 0, absent: 1, rate: 50 } }],
}

const LECTURER_MEMBERSHIPS: AuthUser['memberships'] = [
  { id: 'membership-8', role: 'LECTURER', permissions: [], organization: { id: 'org-1', name: 'Oxford Academy', type: 'ACADEMY', status: 'ACTIVE', ...DEFAULT_SETTINGS } },
]

const MY_TEACHING: MyTeaching = {
  organization: { id: 'org-1', name: 'Oxford Academy' },
  lecturer: { first_name: 'Arben', last_name: 'Hoxha', subjects: ['Mathematics'], employment_type: 'FULL_TIME', department: null, locations: [] },
  academic_year: { name: '2026–27', start_date: '2026-09-01', end_date: '2027-06-30' },
  term: null,
  holiday: null,
  next_term: null,
  groups: [],
  cover: [],
  rescheduled_lessons: [],
}

/** Serves the report, and records the term each request asked for */
const servePerformance = (path: string) => {
  const askedTerms: (string | null)[] = []
  server.use(
    http.get(path, ({ request }) => {
      const termId = new URL(request.url).searchParams.get('term_id')
      askedTerms.push(termId)
      return HttpResponse.json({ data: termId === SPRING.id ? { ...PERFORMANCE, term: SPRING, groups: [], load: { ...PERFORMANCE.load, sessions_taught: 0 } } : PERFORMANCE })
    }),
  )
  return askedTerms
}

describe('lecturer performance: staff page', () => {
  it('shows the term’s sessions, registers, marking, tests, group outcomes and the registers still to take', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    servePerformance(`*/api/organizations/org-1/lecturers/${LECTURER_ID}/performance`)
    renderRoute(`/dashboard/lecturers/${LECTURER_ID}`)

    expect(await screen.findByRole('heading', { level: 1, name: 'Arben Hoxha' })).toBeInTheDocument()
    expect(screen.getByText('Sessions taught').nextElementSibling).toHaveTextContent('2None as a substitute')
    expect(screen.getByText('Registers taken').nextElementSibling).toHaveTextContent('50%1 of 2 sessions')
    expect(screen.getByText('Days to mark').nextElementSibling).toHaveTextContent('2 days1 marked, 1 waiting')
    expect(screen.getByText('Tests with results').nextElementSibling).toHaveTextContent('1 of 1')
    const outcomes = within(screen.getByRole('table', { name: 'Group outcomes' }))
    expect(outcomes.getByRole('rowheader', { name: /Group A/ }).closest('tr')).toHaveTextContent('Group AMathematics2247%150%')
    const missing = within(screen.getByRole('region', { name: 'Registers still to take (1)' }))
    expect(missing.getByText('Group A')).toBeInTheDocument()
    expect(missing.getByText(/11:00/)).toBeInTheDocument()
  })

  it('asks for another term when one is picked', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    const askedTerms = servePerformance(`*/api/organizations/org-1/lecturers/${LECTURER_ID}/performance`)
    const { user } = renderRoute(`/dashboard/lecturers/${LECTURER_ID}`)

    await user.selectOptions(await screen.findByLabelText('Term'), 'Spring · 2026–27')

    await waitFor(() => expect(askedTerms).toContain(SPRING.id))
    expect(await screen.findByText(/no groups of their own this term/)).toBeInTheDocument()
  })

  it('says when the lecturer is not found', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    server.use(http.get('*/api/organizations/org-1/lecturers/gone/performance', () => HttpResponse.json({ error: 'Lecturer not found' }, { status: 404 })))
    renderRoute('/dashboard/lecturers/gone')

    expect(await screen.findByText('Lecturer not found.')).toBeInTheDocument()
  })

  it('sends a lecturer away from another lecturer’s page', async () => {
    signInAs(buildUser({ memberships: LECTURER_MEMBERSHIPS }))
    server.use(http.get('*/api/organizations/org-1/me/lecturer', () => HttpResponse.json({ data: MY_TEACHING })))
    servePerformance('*/api/organizations/org-1/me/teaching/performance')
    const { router } = renderRoute(`/dashboard/lecturers/${LECTURER_ID}`)

    await waitFor(() => expect(router.state.location.pathname).not.toBe(`/dashboard/lecturers/${LECTURER_ID}`))
  })
})

describe('lecturer performance: the lecturer’s own view', () => {
  it('shows Your teaching on My teaching, from their own report', async () => {
    signInAs(buildUser({ memberships: LECTURER_MEMBERSHIPS }))
    server.use(http.get('*/api/organizations/org-1/me/lecturer', () => HttpResponse.json({ data: MY_TEACHING })))
    servePerformance('*/api/organizations/org-1/me/teaching/performance')
    const { user } = renderRoute('/dashboard/my-teaching')

    await user.click(await screen.findByRole('tab', { name: 'Your teaching' }))
    const yours = within(await screen.findByRole('region', { name: 'Your teaching' }))
    expect(await yours.findByText('Registers taken')).toBeInTheDocument()
    expect(yours.getByRole('table', { name: 'Group outcomes' })).toHaveTextContent('47%')
    expect(yours.getByText(/attendance counts the sessions you taught/)).toBeInTheDocument()
  })
})
