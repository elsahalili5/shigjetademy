import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '@shigjetademy/shared/auth'
import type { CourseCertificate, StudentReport } from '@shigjetademy/shared/grades'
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

const certificateFor = (group: typeof GROUP_A): CourseCertificate => ({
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
})
