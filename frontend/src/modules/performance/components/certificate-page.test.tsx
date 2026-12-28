import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '@shigjetademy/shared/auth'
import type { IssuedCertificate, StaffCertificate, StudentReport } from '@shigjetademy/shared/grades'
import { buildUser, DEFAULT_SETTINGS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const OWNER_MEMBERSHIPS: AuthUser['memberships'] = [
  { id: 'membership-me', role: 'OWNER', permissions: [], organization: { id: 'org-1', name: 'Prishtina Language Academy', type: 'ACADEMY', status: 'ACTIVE', ...DEFAULT_SETTINGS } },
]

const GROUP_A = { id: 'group-a', name: 'Group A', course_name: 'English B2', is_archived: false }
const GROUP_1 = { id: 'group-1', name: 'Group 1', course_name: 'Mathematics', is_archived: false }

const REPORT: StudentReport = {
  terms: [],
  term: null,
  student: { id: 'student-1', first_name: 'Alba', last_name: 'Krasniqi' },
  groups: [
    { group: GROUP_A, grades: [], average: null },
    { group: GROUP_1, grades: [], average: null },
  ],
}

const certificateFor = (group: typeof GROUP_A): StaffCertificate => ({
  organization: { name: 'Prishtina Language Academy', address: 'Rruga Garibaldi 12, Prishtina' },
  student: { id: 'student-1', first_name: 'Alba', last_name: 'Krasniqi', student_number: 'STU-0001' },
  course: { name: group.course_name, level: 'B2' },
  group: { id: group.id, name: group.name },
  started_on: '2026-09-14',
  finished_on: '2026-12-23',
  lecturer_name: 'Arben Hoxha',
  director_name: 'Besa Kelmendi',
  attendance_percent: 96,
  average_percent: 84,
  issued_on: '2026-12-26',
  certificate_number: 'SH-1A2B3C4D',
  issued_at: null,
})

const serve = () => {
  server.use(
    http.get('*/api/organizations/org-1/grades/students/student-1/report', () => HttpResponse.json({ data: REPORT })),
    http.get('*/api/organizations/org-1/grades/students/student-1/certificates/:groupId', ({ params }) => HttpResponse.json({ data: certificateFor(params.groupId === GROUP_1.id ? GROUP_1 : GROUP_A) })),
  )
}

describe('a student’s certificate of completion', () => {
  it('opens from the student’s report and shows the course, dates, results, signatures and number', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    serve()
    const { user } = renderRoute('/dashboard/performance/student-1')

    await user.click(await screen.findByRole('link', { name: 'Certificate' }))

    const certificate = within(await screen.findByRole('article', { name: 'Certificate of completion for Alba Krasniqi' }))
    expect(certificate.getByRole('heading', { name: 'Certificate of completion' })).toBeInTheDocument()
    expect(certificate.getByText('English B2')).toBeInTheDocument()
    expect(certificate.getByText(/with Group A, from 14 Sep 2026 to 23 Dec 2026/)).toBeInTheDocument()
    expect(certificate.getByText('96%')).toBeInTheDocument()
    expect(certificate.getByText('84%')).toBeInTheDocument()
    expect(certificate.getByText('Arben Hoxha')).toBeInTheDocument()
    expect(certificate.getByText('Besa Kelmendi')).toBeInTheDocument()
    expect(certificate.getByText('No. SH-1A2B3C4D')).toBeInTheDocument()
  })

  it('switches to another of the student’s courses and prints through the browser', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    serve()
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined)
    const { user } = renderRoute('/dashboard/performance/student-1/certificate')

    await screen.findByRole('article', { name: /Certificate of completion/ })
    await user.selectOptions(screen.getByLabelText('Course'), 'group-1')

    expect(await screen.findByText(/with Group 1/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Download PDF' }))
    expect(print).toHaveBeenCalledOnce()
  })

  it('issues it to the student, and then offers to update it instead', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    serve()
    let issuedFor = ''
    server.use(
      http.post('*/api/organizations/org-1/grades/students/student-1/certificates/:groupId/issue', ({ params }) => {
        issuedFor = String(params.groupId)
        return HttpResponse.json({ data: { issued_at: '2026-12-27T10:00:00.000Z', is_first_issue: true } }, { status: 201 })
      }),
    )
    const { user } = renderRoute('/dashboard/performance/student-1/certificate')

    expect(await screen.findByText(/Not issued yet. Issue it to show it to Alba and their parents/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Issue to student' }))

    expect(await screen.findByText('Issued. Alba and their parents were told in the app and by email.')).toBeInTheDocument()
    expect(screen.getByText(/Issued on 27 Dec 2026/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Update issued certificate' })).toBeInTheDocument()
    expect(issuedFor).toBe('group-a')
  })
})

const STUDENT_MEMBERSHIPS: AuthUser['memberships'] = [{ ...OWNER_MEMBERSHIPS[0], id: 'membership-student', role: 'STUDENT' }]

const GUARDIAN_MEMBERSHIPS: AuthUser['memberships'] = [{ ...OWNER_MEMBERSHIPS[0], id: 'membership-parent', role: 'GUARDIAN' }]

const issued = (group: typeof GROUP_A, id: string): IssuedCertificate => {
  const { issued_at: _issuedAt, ...certificate } = certificateFor(group)
  return { id, issued_at: '2026-12-27T10:00:00.000Z', certificate }
}

describe('a student’s and parent’s certificates', () => {
  it('lists the student’s issued certificates and opens one to read and download', async () => {
    signInAs(buildUser({ memberships: STUDENT_MEMBERSHIPS }))
    server.use(http.get('*/api/organizations/org-1/me/certificates', () => HttpResponse.json({ data: [issued(GROUP_A, 'cert-a'), issued(GROUP_1, 'cert-1')] })))
    const { user } = renderRoute('/dashboard/my-certificates')

    const list = await screen.findByRole('list', { name: 'Certificates' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText(/with Group A/)).toBeInTheDocument()
    await user.click(within(list).getByRole('button', { name: 'Open the certificate for Mathematics' }))
    expect(await screen.findByText(/with Group 1/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download PDF' })).toBeInTheDocument()
  })

  it('says when nothing was issued yet', async () => {
    signInAs(buildUser({ memberships: STUDENT_MEMBERSHIPS }))
    server.use(http.get('*/api/organizations/org-1/me/certificates', () => HttpResponse.json({ data: [] })))
    renderRoute('/dashboard/my-certificates')

    expect(await screen.findByText('No certificates yet')).toBeInTheDocument()
  })

  it('shows a parent their child’s certificates on a Certificates tab', async () => {
    signInAs(buildUser({ memberships: GUARDIAN_MEMBERSHIPS }))
    server.use(
      http.get('*/api/organizations/org-1/me/children/student-1', () => HttpResponse.json({ data: { student: { id: 'student-1', first_name: 'Alba', last_name: 'Krasniqi' } } })),
      http.get('*/api/organizations/org-1/me/children/student-1/certificates', () => HttpResponse.json({ data: [issued(GROUP_A, 'cert-a')] })),
    )
    renderRoute('/dashboard/my-children/student-1?tab=certificates')

    expect(await screen.findByRole('article', { name: 'Certificate of completion for Alba Krasniqi' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open the certificate for English B2' })).toHaveAttribute('aria-current', 'true')
  })
})

describe('certificates on the student’s page', () => {
  it('lists each course with whether it was issued, and opens its certificate', async () => {
    signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
    serve()
    server.use(
      http.get('*/api/organizations/org-1/my-students/student-1', () =>
        HttpResponse.json({ data: { student: { id: 'student-1', first_name: 'Alba', last_name: 'Krasniqi' }, groups: [], attendance: [], summary: { present: 0, tardy: 0, absent: 0, rate: null } } }),
      ),
      http.get('*/api/organizations/org-1/guardians*', () => HttpResponse.json({ data: [] })),
      http.get('*/api/organizations/org-1/students/student-1/guardians', () => HttpResponse.json({ data: [] })),
      http.get('*/api/organizations/org-1/students/student-1/documents', () => HttpResponse.json({ data: [] })),
      http.get('*/api/organizations/org-1/grades/students/student-1/certificates', () =>
        HttpResponse.json({ data: [{ group: GROUP_A, issued_at: '2026-12-27T10:00:00.000Z' }, { group: GROUP_1, issued_at: null }] }),
      ),
    )
    const { user } = renderRoute('/dashboard/students/student-1')

    const list = await screen.findByRole('list', { name: 'Certificates' })
    const rows = within(list).getAllByRole('listitem')
    expect(rows[0]).toHaveTextContent('English B2 · Group A')
    expect(rows[0]).toHaveTextContent('Issued 27 Dec 2026')
    expect(rows[1]).toHaveTextContent('Not issued yet')
    await user.click(within(list).getByRole('link', { name: 'Open the certificate for Mathematics' }))

    expect(await screen.findByText(/with Group 1/)).toBeInTheDocument()
  })
})

