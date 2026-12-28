import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { AuthUser } from '@shigjetademy/shared/auth'
import type { MyChild, MyChildDetail } from '@shigjetademy/shared/guardians'
import type { Invoice, OverdueStudent, StudentAccess } from '@shigjetademy/shared/payments'
import type { MySchool } from '@shigjetademy/shared/students'
import { buildUser, DEFAULT_SETTINGS, OWNER_MEMBERSHIPS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'
import { TIMETABLE_GROUP } from '#/test/timetable-fixtures'

const membership = (role: 'STUDENT' | 'GUARDIAN'): AuthUser['memberships'] => [
  { id: 'membership-9', role, permissions: [], organization: { id: 'org-1', name: 'Oxford Academy', type: 'ACADEMY', status: 'ACTIVE', ...DEFAULT_SETTINGS } },
]

const SUSPENDED: StudentAccess = {
  status: 'SUSPENDED',
  outstanding: [{ currency: 'EUR', amount_minor: 10000 }],
  overdue: [{ currency: 'EUR', amount_minor: 10000 }],
  overdue_since: '2026-10-17',
  suspends_on: '2026-11-17',
  suspended_at: '2026-11-17T03:00:00.000Z',
}

const GRACE: StudentAccess = { ...SUSPENDED, status: 'GRACE', overdue_since: '2026-12-01', suspends_on: '2027-01-01', suspended_at: null }

const OVERDUE_INVOICE: Invoice = {
  id: 'invoice-1',
  description: 'Mathematics · Group A · Course fee',
  amount_minor: 10000,
  credit_minor: 0,
  currency: 'EUR',
  due_date: '2026-10-17',
  status: 'OPEN',
  issued_at: '2026-10-10T09:00:00.000Z',
  paid_at: null,
  voided_at: null,
  student: { id: 'student-1', first_name: 'Arta', last_name: 'Gashi' },
  course: { id: 'course-1', name: 'Mathematics' },
  is_overdue: true,
  has_pending_payment: false,
  refunded_minor: 0,
  refundable_minor: 0,
}

const MY_SCHOOL: MySchool = {
  organization: { id: 'org-1', name: 'Oxford Academy' },
  student: { first_name: 'Arta', last_name: 'Gashi', student_number: 'STU-0001' },
  academic_year: null,
  term: null,
  groups: [],
  rescheduled_lessons: [],
}

const serveStudent = (access: StudentAccess) => {
  signInAs(buildUser({ memberships: membership('STUDENT') }))
  server.use(
    http.get('*/api/organizations/org-1/me/access', () => HttpResponse.json({ data: access })),
    http.get('*/api/organizations/org-1/me/invoices', () => HttpResponse.json({ data: [OVERDUE_INVOICE] })),
    http.get('*/api/organizations/org-1/me/student', () =>
      access.status === 'SUSPENDED' ? HttpResponse.json({ error: 'Your access is suspended', code: 'PAYMENT_OVERDUE' }, { status: 402 }) : HttpResponse.json({ data: MY_SCHOOL }),
    ),
  )
}

describe('A student whose access is suspended', () => {
  it('sees why in place of their learning pages, with what they owe and a way to pay', async () => {
    serveStudent(SUSPENDED)
    const { user, router } = renderRoute('/dashboard/my-school')

    const notice = await screen.findByRole('alert')
    expect(within(notice).getByRole('heading', { name: 'Your access is paused' })).toBeInTheDocument()
    expect(notice).toHaveTextContent('overdue for more than 30 days')
    expect(notice).toHaveTextContent('Outstanding: €100.00')
    await user.click(within(notice).getByRole('link', { name: 'Pay now' }))

    expect(router.state.location.pathname).toBe('/dashboard/my-payments')
    expect(await screen.findByRole('button', { name: 'Pay Mathematics · Group A · Course fee' })).toBeInTheDocument()
  })

  it('still reaches Payments, which says access is paused and comes back once paid', async () => {
    serveStudent(SUSPENDED)
    renderRoute('/dashboard/my-payments')

    const notice = await screen.findByRole('alert')
    expect(notice).toHaveTextContent('Learning access is paused')
    expect(notice).toHaveTextContent('Outstanding: €100.00')
    expect(screen.getByRole('region', { name: 'To pay' })).toHaveTextContent('Mathematics · Group A · Course fee')
  })
})

describe('A student in the grace period', () => {
  it('uses their pages as normal and is told on Payments when access would pause', async () => {
    serveStudent(GRACE)
    renderRoute('/dashboard/my-payments')

    const notice = (await screen.findByText('€100.00 is overdue')).closest('[role="status"]')
    expect(notice).toHaveTextContent('€100.00 is overdue since 1 Dec 2026')
    expect(notice).toHaveTextContent('pauses on 1 Jan 2027')
    expect(screen.queryByRole('heading', { name: 'Your access is paused' })).not.toBeInTheDocument()
  })
})

describe('A parent', () => {
  it('sees the child’s suspended access and outstanding balance on the Payments tab', async () => {
    const arta: MyChild = { id: 'student-1', first_name: 'Arta', last_name: 'Gashi' }
    const detail: MyChildDetail = { student: arta, groups: [TIMETABLE_GROUP], rescheduled_lessons: [], attendance: [], summary: { present: 0, tardy: 0, absent: 0, rate: null } }
    signInAs(buildUser({ memberships: membership('GUARDIAN') }))
    server.use(
      http.get('*/api/organizations/org-1/me/children/student-1/access', () => HttpResponse.json({ data: SUSPENDED })),
      http.get('*/api/organizations/org-1/me/children/student-1/invoices', () => HttpResponse.json({ data: [OVERDUE_INVOICE] })),
      http.get('*/api/organizations/org-1/me/children/student-1', () => HttpResponse.json({ data: detail })),
      http.get('*/api/organizations/org-1/me/children', () => HttpResponse.json({ data: [arta] })),
    )
    renderRoute('/dashboard/my-children/student-1?tab=payments')

    const notice = await screen.findByRole('alert')
    expect(notice).toHaveTextContent('Learning access is paused')
    expect(notice).toHaveTextContent('Outstanding: €100.00')
    expect(await screen.findByRole('button', { name: 'Pay Mathematics · Group A · Course fee' })).toBeInTheDocument()
  })
})

describe('Staff', () => {
  it('see which students are suspended or in their grace period on the Overdue tab', async () => {
    const overdue: OverdueStudent[] = [
      { ...SUSPENDED, status: 'SUSPENDED', student: { id: 'student-1', first_name: 'Arta', last_name: 'Gashi', student_number: 'STU-0001' } },
      { ...GRACE, status: 'GRACE', overdue: [{ currency: 'EUR', amount_minor: 4500 }], student: { id: 'student-2', first_name: 'Besa', last_name: 'Krasniqi', student_number: 'STU-0002' } },
    ]
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    server.use(
      http.get('*/api/organizations/org-1/payments/summary', () => HttpResponse.json({ data: { totals: [] } })),
      http.get('*/api/organizations/org-1/payments/transactions', () => HttpResponse.json({ data: [] })),
      http.get('*/api/organizations/org-1/payments/overdue-students', () => HttpResponse.json({ data: overdue })),
    )
    const { user } = renderRoute('/dashboard/payments')

    await user.click(await screen.findByRole('tab', { name: /Overdue/ }))

    const [arta, besa] = within(await screen.findByRole('list', { name: 'Overdue students' })).getAllByRole('listitem')
    expect(arta).toHaveTextContent('Arta Gashi')
    expect(arta).toHaveTextContent('Suspended')
    expect(arta).toHaveTextContent('Access paused since 17 Nov 2026')
    expect(arta).toHaveTextContent('€100.00')
    expect(besa).toHaveTextContent('Grace period')
    expect(besa).toHaveTextContent('Access pauses on 1 Jan 2027')
    expect(besa).toHaveTextContent('€45.00')
  })
})

describe('A public school', () => {
  const OVERDUE: StudentAccess = { ...SUSPENDED, status: 'OVERDUE', suspends_on: null, suspended_at: null }

  it('lets an overdue student use their pages, and only says what is owed', async () => {
    serveStudent(OVERDUE)
    server.use(http.get('*/api/organizations/org-1/me/student', () => HttpResponse.json({ data: MY_SCHOOL })))
    renderRoute('/dashboard/my-payments')

    const notice = (await screen.findByText('€100.00 is overdue')).closest('[role="status"]')
    expect(notice).toHaveTextContent('since 17 Oct 2026. Please pay it when you can.')
    expect(notice).not.toHaveTextContent(/pause/i)
    expect(screen.queryByRole('heading', { name: 'Your access is paused' })).not.toBeInTheDocument()
  })

  it('shows staff overdue students without any access rule or pause date', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    server.use(
      http.get('*/api/organizations/org-1/payments/summary', () => HttpResponse.json({ data: { totals: [] } })),
      http.get('*/api/organizations/org-1/payments/transactions', () => HttpResponse.json({ data: [] })),
      http.get('*/api/organizations/org-1/payments/overdue-students', () =>
        HttpResponse.json({ data: [{ ...OVERDUE, status: 'OVERDUE', student: { id: 'student-1', first_name: 'Arta', last_name: 'Gashi', student_number: 'STU-0001' } }] }),
      ),
    )
    const { user } = renderRoute('/dashboard/payments')

    await user.click(await screen.findByRole('tab', { name: /Overdue/ }))

    expect(await screen.findByText(/As a public school, nobody’s access is ever paused over unpaid fees/)).toBeInTheDocument()
    const [arta] = within(screen.getByRole('list', { name: 'Overdue students' })).getAllByRole('listitem')
    expect(arta).toHaveTextContent('Overdue')
    expect(arta).not.toHaveTextContent(/Access pause|Suspended|Grace/)
  })
})
