import { cleanup, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { buildUser, OWNER_MEMBERSHIPS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const ANNOUNCEMENT = { message: 'Planned maintenance on Sunday from 22:00 to 23:00.', ends_on: null }

const openDashboard = (announcement: typeof ANNOUNCEMENT | null) => {
  signInAs(buildUser({ memberships: OWNER_MEMBERSHIPS }))
  server.use(
    http.get('*/api/platform/announcement', () => HttpResponse.json({ data: announcement })),
    http.get('*/api/organizations/org-1/overview', () => HttpResponse.json({ data: { counts: { members: 1, admins: 0, pending_invitations: 0 }, pending_invitations: [], activity: [], members_by_role: { OWNER: 1, ADMIN: 0, LECTURER: 0, STUDENT: 0, GUARDIAN: 0 }, members_per_week: [] } })),
  )
  return renderRoute('/dashboard/overview')
}

describe('Shigjetademy’s announcement in a school’s dashboard', () => {
  it('shows across the top, and closing it hides it, also after coming back', async () => {
    const { user } = openDashboard(ANNOUNCEMENT)

    const strip = await screen.findByRole('region', { name: 'Announcement from Shigjetademy' })
    expect(within(strip).getByText(ANNOUNCEMENT.message)).toBeInTheDocument()

    await user.click(within(strip).getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByRole('region', { name: 'Announcement from Shigjetademy' })).not.toBeInTheDocument()

    cleanup()
    openDashboard(ANNOUNCEMENT)
    await screen.findByRole('heading', { name: 'Overview' })
    expect(screen.queryByRole('region', { name: 'Announcement from Shigjetademy' })).not.toBeInTheDocument()
  })

  it('shows nothing when there is no announcement', async () => {
    openDashboard(null)

    await screen.findByRole('heading', { name: 'Overview' })
    expect(screen.queryByRole('region', { name: 'Announcement from Shigjetademy' })).not.toBeInTheDocument()
  })
})
