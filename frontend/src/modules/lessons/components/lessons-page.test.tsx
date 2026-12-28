import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LessonPlan, LessonScheduleItem } from '@shigjetademy/shared/lesson-plans'
import type { AuthUser } from '@shigjetademy/shared/auth'
import { buildUser, DEFAULT_SETTINGS, OWNER_MEMBERSHIPS, signInAs, YLLKA_ADMIN_MEMBERSHIP } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

// Monday 9 November 2026, 11:00 in Belgrade, the organizations' time zone; already Monday there at 23:30 UTC on Sunday
const MONDAY_MORNING = '2026-11-09T10:00:00.000Z'
const MONDAY = '2026-11-09'

const LECTURER_MEMBERSHIPS: AuthUser['memberships'] = [
  { id: 'membership-8', role: 'LECTURER', permissions: [], organization: { id: 'org-1', name: 'Oxford Academy', type: 'ACADEMY', status: 'ACTIVE', ...DEFAULT_SETTINGS } },
]

const LECTURER = buildUser({ first_name: 'Arben', last_name: 'Hoxha', email: 'arben@lecturer.test', memberships: LECTURER_MEMBERSHIPS })

const lesson = (overrides: Partial<LessonScheduleItem>): LessonScheduleItem => ({
  date: MONDAY,
  group_id: 'group-a',
  name: 'Group A',
  course: 'Mathematics',
  location: 'Main campus',
  start_time: '17:00',
  end_time: '18:30',
  rescheduled_from: null,
  has_topic: false,
  is_covered: false,
  ...overrides,
})

const GROUP_A = lesson({})

const GROUP_B = lesson({ group_id: 'group-b', name: 'Group B', course: 'English', location: null, start_time: '19:00', end_time: '20:00', has_topic: true })

const TUESDAY_LESSON = lesson({ date: '2026-11-10', group_id: 'group-b', name: 'Group B', course: 'English', location: null, start_time: '09:00', end_time: '10:00', rescheduled_from: { date: '2026-11-06', start_time: '19:00' } })

const EARLIER_LESSON = lesson({ date: '2026-11-02', is_covered: true, has_topic: true })

type ServeScheduleParams = {
  organizationId?: string
  upcoming?: LessonScheduleItem[]
  earlier?: LessonScheduleItem[]
}

/** Answers the lesson list for the range asked, and records each range */
const serveSchedule = ({ organizationId = 'org-1', upcoming = [GROUP_A, GROUP_B, TUESDAY_LESSON], earlier = [EARLIER_LESSON] }: ServeScheduleParams = {}) => {
  const ranges: string[] = []
  server.use(
    http.get(`*/api/organizations/${organizationId}/lesson-plans/schedule`, ({ request }) => {
      const params = new URL(request.url).searchParams
      const from = params.get('from') ?? ''
      ranges.push(`${from}..${params.get('to') ?? ''}`)
      return HttpResponse.json({ data: from >= MONDAY ? upcoming : earlier })
    }),
  )
  return ranges
}

const PLAN: LessonPlan = { group_id: 'group-a', date: MONDAY, start_time: '17:00', end_time: '18:30', rescheduled_from: null, topic: null, covered: null, can_edit_covered: true, can_edit: true }

const PLAN_PATH = `*/api/organizations/org-1/groups/group-a/lesson-plans/${MONDAY}/17\\:00`

/** Answers Group A's plan on Monday and saves fields into it the way the server does, recording every request */
const servePlan = (initial: LessonPlan = PLAN) => {
  const fake = { plan: initial, reads: 0, topicBodies: new Array<unknown>(), coveredBodies: new Array<unknown>() }
  server.use(
    http.get(PLAN_PATH, () => {
      fake.reads += 1
      return HttpResponse.json({ data: fake.plan })
    }),
    http.put(`${PLAN_PATH}/topic`, async ({ request }) => {
      const body: unknown = await request.json()
      fake.topicBodies.push(body)
      const { topic } = body as { topic: string | null }
      fake.plan = { ...fake.plan, topic }
      return HttpResponse.json({ data: fake.plan })
    }),
    http.put(`${PLAN_PATH}/covered`, async ({ request }) => {
      const body: unknown = await request.json()
      fake.coveredBodies.push(body)
      const { covered } = body as { covered: string | null }
      fake.plan = { ...fake.plan, covered }
      return HttpResponse.json({ data: fake.plan })
    }),
  )
  return fake
}

type OpenPlanParams = {
  plan?: LessonPlan
}

/** Signs in as the lecturer and opens Group A's 17:00 session on Monday */
const openPlan = async ({ plan = PLAN }: OpenPlanParams = {}) => {
  signInAs(LECTURER)
  serveSchedule()
  const fake = servePlan(plan)
  const rendered = renderRoute('/dashboard/lessons')
  await rendered.user.click(await screen.findByRole('button', { name: /Group A · Mathematics/ }))
  return { ...rendered, fake, section: await screen.findByRole('region', { name: 'Group A' }) }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(MONDAY_MORNING))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('LessonsPage: the list of lessons', () => {
  it('lists the next four weeks from the organization’s today, under their days, with how far each plan has got', async () => {
    vi.setSystemTime(new Date('2026-11-08T23:30:00.000Z'))
    signInAs(LECTURER)
    const ranges = serveSchedule()
    renderRoute('/dashboard/lessons')

    expect(await screen.findByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument()
    const list = within(await screen.findByRole('region', { name: 'Lessons to plan' }))
    expect(list.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(['Mon 9 Nov', 'Tue 10 Nov'])
    expect(list.getByRole('button', { name: /Group A · Mathematics/ })).toHaveTextContent('Not planned')
    expect(list.getByRole('button', { name: /19:00–20:00/ })).toHaveTextContent('Topic set')
    expect(list.getByRole('button', { name: /09:00/ })).toHaveTextContent('Moved from Fri 6 Nov, 19:00')
    expect(ranges).toEqual(['2026-11-09..2026-12-06'])
  })

  it('switches to the last four weeks, and says when a view has no lessons', async () => {
    signInAs(LECTURER)
    const ranges = serveSchedule({ upcoming: [] })
    const { user } = renderRoute('/dashboard/lessons')

    expect(await screen.findByText('No lessons in the next 4 weeks')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Earlier' }))

    expect(await screen.findByRole('button', { name: /Group A · Mathematics/ })).toHaveTextContent('Covered')
    expect(ranges).toEqual(['2026-11-09..2026-12-06', '2026-10-12..2026-11-08'])
  })

  it('jumps to one day picked on the calendar, and goes back to the weeks from the tabs', async () => {
    signInAs(LECTURER)
    const ranges = serveSchedule({ upcoming: [TUESDAY_LESSON] })
    const { user } = renderRoute('/dashboard/lessons')

    await screen.findByRole('button', { name: /09:00/ })
    await user.type(screen.getByLabelText('Go to a day'), '2027-01-11')

    expect(await screen.findByRole('button', { name: 'Upcoming' })).toHaveAttribute('aria-pressed', 'false')
    expect(ranges.at(-1)).toBe('2027-01-11..2027-01-11')
    expect(screen.queryByText('Today and the next 4 weeks')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Upcoming' }))
    expect(screen.getByRole('button', { name: 'Upcoming' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Go to a day')).toHaveValue('')
  })

  it('offers to try again when the lessons fail to load', async () => {
    signInAs(LECTURER)
    server.use(http.get('*/api/organizations/org-1/lesson-plans/schedule', () => HttpResponse.json({ error: 'Down' }, { status: 500 })))
    renderRoute('/dashboard/lessons')

    expect(await screen.findByText('We couldn’t load the lessons.')).toBeInTheDocument()
  })

  it('marks a lesson planned in the list as soon as its topic is saved', async () => {
    const { section, user } = await openPlan()

    await user.type(within(section).getByLabelText('Topic'), 'Fractions')
    await user.click(within(section).getByRole('button', { name: 'Save topic' }))

    await vi.waitFor(() => expect(screen.getByRole('button', { name: /Group A · Mathematics/ })).toHaveTextContent('Topic set'))
  })
})

describe('LessonsPage: writing the topic', () => {
  it('sets the topic at any time, including before the session starts', async () => {
    const { section, user, fake } = await openPlan({ plan: { ...PLAN, can_edit_covered: false } })

    await user.clear(within(section).getByLabelText('Topic'))
    await user.type(within(section).getByLabelText('Topic'), 'Fractions')
    await user.click(within(section).getByRole('button', { name: 'Save topic' }))

    await vi.waitFor(() => expect(fake.topicBodies).toEqual([{ topic: 'Fractions' }]))
    expect(within(section).getByRole('button', { name: 'Save topic' })).toBeDisabled()
  })

  it('shows the error when saving the topic fails', async () => {
    const { section, user } = await openPlan()
    server.use(http.put(`${PLAN_PATH}/topic`, () => HttpResponse.json({ error: 'Down' }, { status: 500 })))

    await user.type(within(section).getByLabelText('Topic'), 'Fractions')
    await user.click(within(section).getByRole('button', { name: 'Save topic' }))

    expect(await within(section).findByRole('alert')).toHaveTextContent('Down')
  })
})

describe('LessonsPage: writing what was covered', () => {
  it('lets covered be set once the session has started', async () => {
    const { section, user, fake } = await openPlan()

    await user.type(within(section).getByLabelText('Covered'), 'Covered fractions')
    await user.click(within(section).getByRole('button', { name: 'Save covered' }))

    await vi.waitFor(() => expect(fake.coveredBodies).toEqual([{ covered: 'Covered fractions' }]))
  })

  it('says when covered opens, and offers no field before then', async () => {
    const { section } = await openPlan({ plan: { ...PLAN, can_edit_covered: false } })

    expect(within(section).getByText('Opens at 17:00.')).toBeInTheDocument()
    expect(within(section).queryByLabelText('Covered')).not.toBeInTheDocument()
  })

  it('shows the error when saving covered fails', async () => {
    const { section, user } = await openPlan()
    server.use(http.put(`${PLAN_PATH}/covered`, () => HttpResponse.json({ error: 'This session hasn’t started yet.' }, { status: 409 })))

    await user.type(within(section).getByLabelText('Covered'), 'Covered fractions')
    await user.click(within(section).getByRole('button', { name: 'Save covered' }))

    expect(await within(section).findByRole('alert')).toHaveTextContent('This session hasn’t started yet.')
  })
})

describe('LessonsPage: access', () => {
  it('gives a lecturer Lessons beside My teaching and Attendance in the sidebar', async () => {
    signInAs(LECTURER)
    serveSchedule()
    renderRoute('/dashboard/lessons')

    const modules = await screen.findByRole('navigation', { name: 'Modules' })
    expect(within(modules).getAllByRole('link').map((link) => link.textContent)).toEqual(['My teaching', 'Attendance', 'Lessons', 'Learning materials', 'Assignments', 'Tests', 'Grades', 'Reports'])
    // Students is a menu that opens to Students List and Student Notes
    expect(within(modules).getByRole('button', { name: 'Students' })).toHaveAttribute('aria-expanded', 'false')
    expect(within(modules).getByRole('link', { name: 'Lessons' })).toHaveAttribute('href', '/dashboard/lessons')
  })

  it('opens from the owner’s sidebar', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    serveSchedule()
    renderRoute('/dashboard/lessons')

    await screen.findByRole('button', { name: /Group A · Mathematics/ })
    expect(within(screen.getByRole('navigation', { name: 'Modules' })).getByRole('link', { name: 'Lessons' })).toHaveAttribute('href', '/dashboard/lessons')
  })

  it('shows the owner a lecturer’s plan to read, with nothing to change', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    serveSchedule()
    servePlan({ ...PLAN, topic: 'Fractions', can_edit: false })
    const { user } = renderRoute('/dashboard/lessons')

    expect(await screen.findByText('See what each group planned and covered.')).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: /Group A · Mathematics/ }))

    const section = await screen.findByRole('region', { name: 'Group A' })
    expect(within(section).getByText('Fractions')).toBeInTheDocument()
    expect(within(section).getByText('Nothing recorded yet.')).toBeInTheDocument()
    expect(within(section).getByText('Only the lecturer teaching this lesson can change its plan.')).toBeInTheDocument()
    expect(within(section).queryByRole('textbox')).not.toBeInTheDocument()
    expect(within(section).queryByRole('button', { name: 'Save topic' })).not.toBeInTheDocument()
  })

  it('lets a school admin with MANAGE_COURSES in, with Lessons in the sidebar', async () => {
    signInAs(buildUser({ memberships: [{ ...YLLKA_ADMIN_MEMBERSHIP, permissions: ['MANAGE_COURSES'] }] }))
    serveSchedule({ organizationId: 'org-2' })
    renderRoute('/dashboard/lessons')

    await screen.findByRole('button', { name: /Group A · Mathematics/ })
    expect(within(screen.getByRole('navigation', { name: 'Modules' })).getByRole('link', { name: 'Lessons' })).toHaveAttribute('href', '/dashboard/lessons')
  })

  it('sends a school admin without MANAGE_COURSES back to the dashboard, and hides it from the sidebar', async () => {
    signInAs(buildUser({ memberships: [YLLKA_ADMIN_MEMBERSHIP] }))
    server.use(http.get('*/api/organizations/org-2/*', () => HttpResponse.json({ data: [] })))
    const { router } = renderRoute('/dashboard/lessons')

    await vi.waitFor(() => expect(router.state.location.pathname).not.toBe('/dashboard/lessons'))
    expect(screen.queryByRole('link', { name: 'Lessons' })).not.toBeInTheDocument()
  })

  it('sends a student to My school', async () => {
    signInAs(buildUser({ memberships: [{ ...LECTURER_MEMBERSHIPS[0], role: 'STUDENT' }] }))
    server.use(http.get('*/api/organizations/org-1/me/student', () => HttpResponse.json({ error: 'Not needed' }, { status: 500 })))
    const { router } = renderRoute('/dashboard/lessons')

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/my-school'))
  })
})
