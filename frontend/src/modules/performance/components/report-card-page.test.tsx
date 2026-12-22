import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '@shigjetademy/shared/auth'
import type { ReportCard } from '@shigjetademy/shared/grades'
import { buildUser, DEFAULT_SETTINGS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const AUTUMN = { id: 'term-autumn', name: 'Autumn', start_date: '2026-09-14', end_date: '2026-12-23', year_name: '2026–27' }
const SPRING = { id: 'term-spring', name: 'Spring', start_date: '2027-01-11', end_date: '2027-04-02', year_name: '2026–27' }

const CARD: ReportCard = {
  terms: [SPRING, AUTUMN],
  term: AUTUMN,
  organization: { name: 'Prishtina Language Academy', address: 'Rruga Garibaldi 12, Prishtina', phone: '+383 44 123 456', email: null },
  student: { id: 'student-1', first_name: 'Alba', last_name: 'Krasniqi', student_number: 'STU-0001', date_of_birth: '2009-03-14' },
  groups: [
    {
      group: { id: 'group-a', name: 'Group A', course_name: 'English B2', is_archived: false },
      lecturer_name: 'Arben Hoxha',
      average: { points: 46, max_points: 60, percent: 77 },
      marked_count: 3,
      missing_count: 1,
      attendance: { present: 26, tardy: 2, absent: 1, rate: 97 },
    },
    {
      group: { id: 'group-1', name: 'Group 1', course_name: 'Mathematics', is_archived: false },
      lecturer_name: null,
      average: { points: 18, max_points: 40, percent: 45 },
      marked_count: 1,
      missing_count: 0,
      attendance: { present: 0, tardy: 0, absent: 0, rate: null },
    },
  ],
  average: { points: 64, max_points: 100, percent: 64 },
  attendance: { present: 26, tardy: 2, absent: 1, rate: 97 },
  issued_on: '2026-12-22',
}

const STUDENT_MEMBERSHIPS: AuthUser['memberships'] = [
  { id: 'membership-9', role: 'STUDENT', permissions: [], organization: { id: 'org-1', name: 'Prishtina Language Academy', type: 'ACADEMY', status: 'ACTIVE', ...DEFAULT_SETTINGS } },
]

describe('a student’s report card', () => {
  it('shows the letterhead, each group’s lecturer, average, work and attendance, the overall line and signatures', async () => {
    signInAs(buildUser({ memberships: STUDENT_MEMBERSHIPS }))
    server.use(http.get('*/api/organizations/org-1/me/report-card', () => HttpResponse.json({ data: CARD })))
    renderRoute('/dashboard/report-card')

    const card = within(await screen.findByRole('article', { name: 'Report card for Alba Krasniqi' }))
    expect(card.getByText('Prishtina Language Academy')).toBeInTheDocument()
    expect(card.getByText('Rruga Garibaldi 12, Prishtina · +383 44 123 456')).toBeInTheDocument()
    expect(card.getByText('STU-0001')).toBeInTheDocument()
    const [english, maths] = card.getAllByRole('row').slice(1, 3)
    expect(english).toHaveTextContent('English B2Group AArben Hoxha77%46 / 603 marked1 missing97%26 present · 2 late · 1 absent')
    expect(maths).toHaveTextContent('45%18 / 40 · below pass')
    expect(maths).toHaveTextContent('No registers')
    expect(card.getByRole('rowheader', { name: 'Overall' }).closest('tr')).toHaveTextContent('64%64 / 100')
    expect(card.getByText('Parent or guardian')).toBeInTheDocument()
    expect(card.getByText('Issued on 22 Dec 2026')).toBeInTheDocument()
  })

  it('saves as PDF through the print window, and reads another term when one is picked', async () => {
    signInAs(buildUser({ memberships: STUDENT_MEMBERSHIPS }))
    const askedTerms: (string | null)[] = []
    server.use(
      http.get('*/api/organizations/org-1/me/report-card', ({ request }) => {
        const termId = new URL(request.url).searchParams.get('term_id')
        askedTerms.push(termId)
        return HttpResponse.json({ data: termId === SPRING.id ? { ...CARD, term: SPRING, groups: [] } : CARD })
      }),
    )
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined)
    const { user } = renderRoute('/dashboard/report-card')

    await user.click(await screen.findByRole('button', { name: 'Download PDF' }))
    expect(print).toHaveBeenCalledOnce()

    await user.selectOptions(screen.getByLabelText('Term'), 'Spring · 2026–27')
    await waitFor(() => expect(askedTerms).toContain(SPRING.id))
    expect(await screen.findByText(/isn’t in any group yet/)).toBeInTheDocument()
    print.mockRestore()
  })
})
