import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { OrganizationOverview } from '@shigjetademy/shared/organization'
import { buildUser, OWNER_MEMBERSHIPS, signInAs } from '#/test/fixtures'
import { renderRoute } from '#/test/render-route'
import { server } from '#/test/server'

const EMPTY_OVERVIEW: OrganizationOverview = {
  counts: { members: 1, admins: 0, pending_invitations: 0 },
  pending_invitations: [],
  activity: [],
  members_by_role: { OWNER: 1, ADMIN: 0, LECTURER: 0, STUDENT: 0, GUARDIAN: 0 },
  members_per_week: [],
}

describe('choosing the language while signed in', () => {
  it('switches the dashboard to Albanian and saves it on the account, so emails come in it', async () => {
    const owner = buildUser({ memberships: OWNER_MEMBERSHIPS })
    signInAs(owner)
    const saved: unknown[] = []
    server.use(
      http.get('*/api/organizations/org-1/overview', () => HttpResponse.json({ data: EMPTY_OVERVIEW })),
      http.put('*/api/auth/me/locale', async ({ request }) => {
        const body = await request.json()
        saved.push(body)
        return HttpResponse.json({ data: { ...owner, locale: 'sq' } })
      }),
    )
    const { user } = renderRoute('/dashboard/overview')

    await user.click(within(await screen.findByRole('complementary')).getByRole('button', { name: 'Shqip' }))

    expect(await screen.findByRole('button', { name: 'Dil' })).toBeInTheDocument()
    expect(saved).toEqual([{ locale: 'sq' }])
  })
})
