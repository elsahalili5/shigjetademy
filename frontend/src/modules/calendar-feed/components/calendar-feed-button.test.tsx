import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { AuthUser } from '@shigjetademy/shared/auth'
import type { MySchool } from '@shigjetademy/shared/students'
import { buildUser, DEFAULT_SETTINGS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const STUDENT_MEMBERSHIPS: AuthUser['memberships'] = [
  { id: 'membership-9', role: 'STUDENT', permissions: [], organization: { id: 'org-1', name: 'Oxford Academy', type: 'ACADEMY', status: 'ACTIVE', ...DEFAULT_SETTINGS } },
]

const MY_SCHOOL: MySchool = {
  organization: { id: 'org-1', name: 'Oxford Academy' },
  student: { first_name: 'Arta', last_name: 'Gashi', student_number: 'STU-0007' },
  academic_year: null,
  term: null,
  groups: [],
  rescheduled_lessons: [],
}

const FIRST_TOKEN = 'first-token-aaaaaaaaaaaaaaaaaaaa'
const SECOND_TOKEN = 'second-token-bbbbbbbbbbbbbbbbbbb'

const open = async () => {
  signInAs(buildUser({ memberships: STUDENT_MEMBERSHIPS }))
  let token: string | null = null
  server.use(
    http.get('*/api/organizations/org-1/me/student', () => HttpResponse.json({ data: MY_SCHOOL })),
    http.get('*/api/organizations/org-1/assignments/mine', () => HttpResponse.json({ data: [] })),
    http.get('*/api/organizations/org-1/tests/mine', () => HttpResponse.json({ data: [] })),
    http.get('*/api/organizations/org-1/me/calendar-feed', () => HttpResponse.json({ data: { token } })),
    http.post('*/api/organizations/org-1/me/calendar-feed', () => {
      token = token ? SECOND_TOKEN : FIRST_TOKEN
      return HttpResponse.json({ data: { token } })
    }),
  )
  const rendered = renderRoute('/dashboard/timetable')
  await rendered.user.click(await screen.findByRole('button', { name: 'Add to calendar' }))
  return { ...rendered, dialog: within(await screen.findByRole('dialog', { name: 'Add to your calendar' })) }
}

describe('adding the timetable to a calendar', () => {
  it('creates a private link and offers it to copy, to Google Calendar and to Apple Calendar', async () => {
    const { user, dialog } = await open()

    await user.click(await dialog.findByRole('button', { name: 'Create my link' }))

    const field = await dialog.findByLabelText('Your calendar link')
    expect(field).toHaveValue(`${window.location.origin}/api/calendar/${FIRST_TOKEN}.ics`)
    const webcal = `webcal://${window.location.host}/api/calendar/${FIRST_TOKEN}.ics`
    expect(dialog.getByRole('link', { name: 'Open in Apple Calendar or Outlook' })).toHaveAttribute('href', webcal)
    expect(dialog.getByRole('link', { name: 'Add to Google Calendar' })).toHaveAttribute('href', `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`)
  })

  it('resets the link after asking, so the old one stops working', async () => {
    const { user, dialog } = await open()
    await user.click(await dialog.findByRole('button', { name: 'Create my link' }))
    await dialog.findByLabelText('Your calendar link')

    await user.click(dialog.getByRole('button', { name: 'Reset link' }))
    expect(dialog.getByText('Calendars using the old link stop updating.')).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Reset link' }))

    expect(await dialog.findByDisplayValue(`${window.location.origin}/api/calendar/${SECOND_TOKEN}.ics`)).toBeInTheDocument()
  })
})
