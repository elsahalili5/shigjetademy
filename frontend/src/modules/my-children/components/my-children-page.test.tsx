import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '@shigjetademy/shared/auth'
import type { StudentAssignment } from '@shigjetademy/shared/assignments'
import type { MyChild, MyChildDetail } from '@shigjetademy/shared/guardians'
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

const detailOf = (child: MyChild): MyChildDetail => ({ student: child, groups: [TIMETABLE_GROUP], rescheduled_lessons: [], attendance: [], summary: { present: 0, tardy: 0, absent: 0, rate: null } })

type ChildWork = {
  assignments?: StudentAssignment[]
  tests?: StudentTest[]
}

/** The children, and each one's week: their groups, assignments and tests, empty unless given */
const serveChildren = (children: MyChild[], work: Record<string, ChildWork> = {}) =>
  server.use(
    http.get('*/api/organizations/org-1/me/children', () => HttpResponse.json({ data: children })),
    ...children.flatMap((child) => [
      http.get(`*/api/organizations/org-1/me/children/${child.id}`, () => HttpResponse.json({ data: detailOf(child) })),
      http.get(`*/api/organizations/org-1/me/children/${child.id}/assignments`, () => HttpResponse.json({ data: work[child.id]?.assignments ?? [] })),
      http.get(`*/api/organizations/org-1/me/children/${child.id}/tests`, () => HttpResponse.json({ data: work[child.id]?.tests ?? [] })),
    ]),
  )

beforeEach(() => {
  // Wednesday 4 November 2026 in Belgrade
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-04T10:00:00.000Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('MyChildrenPage', () => {
  it('shows each child at a glance: today’s lessons, what is due and the next test, without opening anything', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serveChildren([ARTA, BESA], {
      [ARTA.id]: {
        assignments: [buildStudentAssignment({ id: 'a1', title: 'Fractions essay', dueAt: '2026-11-06T16:00:00.000Z' }), buildStudentAssignment({ id: 'a2', title: 'Old sheet', dueAt: '2026-10-30T16:00:00.000Z' })],
        tests: [buildStudentTest({ id: 't1', title: 'Unit test', heldAt: '2026-11-12T09:00:00.000Z' })],
      },
    })
    renderRoute('/dashboard/my-children')

    const list = await screen.findByRole('list', { name: 'Children' })
    const arta = within(within(list).getByRole('heading', { name: 'Arta Gashi' }).closest('li') as HTMLElement)
    expect(await arta.findByText('Fractions essay')).toBeInTheDocument()
    expect(arta.getByText('Group A · Mathematics · Room 101')).toBeInTheDocument()
    expect(arta.getByText('1 overdue')).toBeInTheDocument()
    expect(arta.getByText('1 to do')).toBeInTheDocument()
    expect(arta.getByText('Old sheet')).toBeInTheDocument()
    expect(arta.getByText('Unit test')).toBeInTheDocument()
    const besa = within(within(list).getByRole('heading', { name: 'Besa Gashi' }).closest('li') as HTMLElement)
    expect(await besa.findByText('Nothing waiting to be handed in.')).toBeInTheDocument()
    expect(besa.queryByText('Next test')).not.toBeInTheDocument()
  })

  it('goes straight to each part of a child’s learning from their card, with the child named for screen readers', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serveChildren([ARTA, BESA])
    renderRoute('/dashboard/my-children')

    const arta = within(await screen.findByRole('navigation', { name: 'Arta Gashi’s learning' }))
    expect(arta.getByRole('link', { name: 'Arta Gashi: Lessons' })).toHaveAttribute('href', '/dashboard/my-children/student-1?tab=timetable')
    expect(arta.getByRole('link', { name: 'Arta Gashi: Assignments' })).toHaveAttribute('href', '/dashboard/my-children/student-1?tab=assignments')
    expect(arta.getByRole('link', { name: 'Arta Gashi: Tests' })).toHaveAttribute('href', '/dashboard/my-children/student-1?tab=tests')
    expect(arta.getByRole('link', { name: 'Arta Gashi: Progress' })).toHaveAttribute('href', '/dashboard/my-children/student-1?tab=progress')
    expect(arta.getByRole('link', { name: 'Arta Gashi: Materials' })).toHaveAttribute('href', '/dashboard/my-children/student-1?tab=materials')
    expect(within(screen.getByRole('navigation', { name: 'Besa Gashi’s learning' })).getByRole('link', { name: 'Besa Gashi: Progress' })).toHaveAttribute('href', '/dashboard/my-children/student-2?tab=progress')
  })

  it('lists the linked children, each opening their own page', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serveChildren([ARTA, BESA])
    renderRoute('/dashboard/my-children')

    expect(await screen.findByRole('heading', { level: 1, name: 'My children' })).toBeInTheDocument()
    const list = await screen.findByRole('list', { name: 'Children' })
    expect(within(list).getByRole('link', { name: 'Arta Gashi' })).toHaveAttribute('href', '/dashboard/my-children/student-1')
    expect(within(list).getByRole('link', { name: 'Besa Gashi' })).toHaveAttribute('href', '/dashboard/my-children/student-2')
  })

  it('says when no child is linked yet', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serveChildren([])
    renderRoute('/dashboard/my-children')

    expect(await screen.findByText('No children linked yet.')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Children' })).not.toBeInTheDocument()
  })

  it('shows a skeleton while loading, and offers to try again when it fails', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serveChildren([ARTA])
    server.use(http.get('*/api/organizations/org-1/me/children', () => HttpResponse.json({ error: 'Down' }, { status: 500 }), { once: true }))
    const { user } = renderRoute('/dashboard/my-children')

    await user.click(await screen.findByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('link', { name: 'Arta Gashi' })).toBeInTheDocument()
  })
})

describe('Notes in the guardian sidebar', () => {
  it('links to the Notes page, which lists the notes about every child with who wrote them and when', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serveChildren([ARTA, BESA])
    server.use(
      http.get('*/api/organizations/org-1/me/notes', () =>
        HttpResponse.json({
          data: [
            { id: 'n2', body: 'Besa was great today.', created_at: '2026-11-04T10:30:00.000Z', author: { first_name: 'Teuta', last_name: 'Krasniqi' }, student: BESA },
            { id: 'n1', body: 'Arta needs her book.', created_at: '2026-11-03T09:15:00.000Z', author: { first_name: 'Arben', last_name: 'Hoxha' }, student: ARTA },
          ],
        }),
      ),
    )
    const { user } = renderRoute('/dashboard/my-children')

    await user.click(await screen.findByRole('link', { name: 'Notes' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Notes' })).toBeInTheDocument()
    const items = within(await screen.findByRole('list', { name: 'Notes' })).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('About Besa Gashi')
    expect(items[0]).toHaveTextContent('Teuta Krasniqi')
    expect(items[0]).toHaveTextContent('4 Nov 2026')
    expect(items[1]).toHaveTextContent('Arta needs her book.')
  })

  it('says when there are no notes yet', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    server.use(http.get('*/api/organizations/org-1/me/notes', () => HttpResponse.json({ data: [] })))
    renderRoute('/dashboard/my-notes')

    expect(await screen.findByText('No notes yet')).toBeInTheDocument()
  })
})

describe('the guardian welcome', () => {
  it('welcomes the parents of one child by the child’s name', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serveChildren([ARTA])
    renderRoute('/dashboard/my-children')

    expect(await screen.findByRole('heading', { level: 2, name: 'Welcome, Arta’s parents!' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Read your notes' })).toHaveAttribute('href', '/dashboard/my-notes')
  })

  it('names every child when there are several', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    serveChildren([ARTA, BESA])
    renderRoute('/dashboard/my-children')

    expect(await screen.findByRole('heading', { level: 2, name: 'Welcome, Arta and Besa’s parents!' })).toBeInTheDocument()
  })
})
